"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Plus, Pencil, Trash2, ChevronUp, ChevronDown, Save, X, Calendar, ListTodo } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { useConfirm } from "@/components/confirm-dialog";
import { ProjectStatusPicker } from "@/components/project-status-picker";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import { api, type Phase, type Project, type ProjectStatus, type Task, type TaskPriority, type TaskStatus } from "@/lib/api";
import { cn } from "@/lib/utils";

const priorities: TaskPriority[] = ["LOW", "MEDIUM", "HIGH"];
const taskStatuses: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE"];
function taskStatusVariant(status: TaskStatus) {
  switch (status) {
    case "DONE": return "success" as const;
    case "IN_PROGRESS": return "info" as const;
    default: return "secondary" as const;
  }
}
function priorityVariant(priority: TaskPriority) {
  switch (priority) {
    case "HIGH": return "danger" as const;
    case "MEDIUM": return "warning" as const;
    default: return "secondary" as const;
  }
}

export default function ProjectDetailClient() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const [project, setProject] = useState<Project | null>(null);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [tasksByPhase, setTasksByPhase] = useState<Record<string, Task[]>>({});
  const [phaseName, setPhaseName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isOfflineView, setIsOfflineView] = useState(false);
  const [newTask, setNewTask] = useState<Record<string, { title: string; priority: TaskPriority; status: TaskStatus; dueDate: string }>>({});
  const [taskQuery, setTaskQuery] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState<"ALL" | TaskStatus>("ALL");
  const [taskPriorityFilter, setTaskPriorityFilter] = useState<"ALL" | TaskPriority>("ALL");
  const [editingPhaseId, setEditingPhaseId] = useState<string | null>(null);
  const [editingPhaseName, setEditingPhaseName] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState("");
  const [editingTaskDescription, setEditingTaskDescription] = useState("");
  const [editingProject, setEditingProject] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectStatus, setProjectStatus] = useState<ProjectStatus>("PLANNING");
  const [statusSaving, setStatusSaving] = useState(false);
  const { confirm, confirmDialog } = useConfirm();

  async function load() {
    setError(null);
    try {
      const [pRes, phRes] = await Promise.all([api.getProjectCached(projectId), api.listPhasesCached(projectId)]);
      const p = pRes.data;
      const ph = phRes.data;
      setProject(p);
      setProjectName(p.name);
      setProjectDescription(p.description ?? "");
      setProjectStatus(p.status);
      setPhases(ph);
      const taskResults = await Promise.all(ph.map(async (phase) => [phase.id, await api.listTasksCached(projectId, phase.id)] as const));
      setTasksByPhase(Object.fromEntries(taskResults.map(([id, r]) => [id, r.data])));
      setIsOfflineView(pRes.fromCache || phRes.fromCache || taskResults.some(([, r]) => r.fromCache));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load project");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    if (!projectId) return;
    (async () => {
      try {
        const [pRes, phRes] = await Promise.all([api.getProjectCached(projectId), api.listPhasesCached(projectId)]);
        const taskResults = await Promise.all(phRes.data.map(async (phase) => [phase.id, await api.listTasksCached(projectId, phase.id)] as const));
        if (!active) return;
        const p = pRes.data;
        const ph = phRes.data;
        setProject(p);
        setProjectName(p.name);
        setProjectDescription(p.description ?? "");
        setProjectStatus(p.status);
        setPhases(ph);
        setTasksByPhase(Object.fromEntries(taskResults.map(([id, r]) => [id, r.data])));
        setIsOfflineView(pRes.fromCache || phRes.fromCache || taskResults.some(([, r]) => r.fromCache));
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Failed to load project");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [projectId]);

  async function reload() { setLoading(true); await load(); }
  function markQueued(result: { queued: boolean }, message: string) { if (result.queued) setNotice(message); }

  const filteredTasksByPhase = useMemo(() => {
    const q = taskQuery.trim().toLowerCase();
    const out: Record<string, Task[]> = {};
    for (const phase of phases) {
      out[phase.id] = (tasksByPhase[phase.id] ?? []).filter((t) => {
        if (taskStatusFilter !== "ALL" && t.status !== taskStatusFilter) return false;
        if (taskPriorityFilter !== "ALL" && t.priority !== taskPriorityFilter) return false;
        if (!q) return true;
        return t.title.toLowerCase().includes(q) || (t.description ?? "").toLowerCase().includes(q);
      });
    }
    return out;
  }, [phases, taskPriorityFilter, taskQuery, taskStatusFilter, tasksByPhase]);

  async function changeProjectStatus(nextStatus: ProjectStatus) {
    if (!project || project.status === nextStatus) return;
    setStatusSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.updateProject(project.id, {
        name: project.name,
        description: project.description ?? undefined,
        status: nextStatus,
      });
      const updatedProject = res.data ?? { ...project, status: nextStatus };
      setProject(updatedProject);
      setProjectStatus(nextStatus);
      markQueued(res, "Status change saved offline. It will sync when connection returns.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update project status");
    } finally {
      setStatusSaving(false);
    }
  }

  async function saveProject() {
    if (!project) return;
    try {
      const res = await api.updateProject(project.id, { name: projectName, description: projectDescription || undefined, status: projectStatus });
      markQueued(res, "Project update saved offline. It will sync when connection returns.");
      setEditingProject(false);
      if (res.queued) {
        setProject({ ...project, name: projectName, description: projectDescription || null, status: projectStatus });
        return;
      }
      await reload();
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to update project"); }
  }

  async function createPhase(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    try {
      const res = await api.createPhase(projectId, { name: phaseName });
      markQueued(res, "Phase saved offline. It will sync when connection returns.");
      setPhaseName("");
      if (!res.queued) await reload();
    }
    catch (e) { setError(e instanceof Error ? e.message : "Failed to create phase"); }
  }

  async function savePhaseName(phase: Phase) {
    if (!editingPhaseName.trim()) return;
    try {
      const res = await api.updatePhase(projectId, phase.id, { name: editingPhaseName, description: phase.description ?? undefined });
      markQueued(res, "Phase rename saved offline. It will sync when connection returns.");
      if (res.queued) setPhases((prev) => prev.map((x) => x.id === phase.id ? { ...x, name: editingPhaseName } : x));
      setEditingPhaseId(null);
      if (!res.queued) await reload();
    }
    catch (e) { setError(e instanceof Error ? e.message : "Failed to update phase"); }
  }

  async function createTask(phaseId: string) {
    const form = newTask[phaseId] ?? { title: "", priority: "MEDIUM", status: "TODO", dueDate: "" };
    if (!form.title.trim()) return;
    try {
      const res = await api.createTask(projectId, phaseId, { title: form.title, priority: form.priority, status: form.status, dueDate: form.dueDate || null });
      markQueued(res, "Task saved offline. It will sync when connection returns.");
      setNewTask((s) => ({ ...s, [phaseId]: { title: "", priority: "MEDIUM", status: "TODO", dueDate: "" } }));
      if (!res.queued) await reload();
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to create task"); }
  }

  async function movePhase(index: number, dir: -1 | 1) {
    const next = [...phases];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    const prev = phases;
    setPhases(next);
    try {
      const res = await api.reorderPhases(projectId, next.map((p) => p.id));
      markQueued(res, "Phase reorder saved offline. It will sync when connection returns.");
      if (!res.queued) await reload();
    }
    catch (e) { setPhases(prev); setError(e instanceof Error ? e.message : "Failed to reorder phases"); }
  }

  async function updateTask(phaseId: string, task: Task, patch: Partial<Task>) {
    try {
      const res = await api.updateTask(projectId, phaseId, task.id, {
        title: patch.title ?? task.title,
        description: patch.description ?? task.description ?? undefined,
        priority: (patch.priority ?? task.priority) as TaskPriority,
        status: (patch.status ?? task.status) as TaskStatus,
        dueDate: (patch.dueDate ?? task.dueDate) ?? null,
      });
      markQueued(res, "Task update saved offline. It will sync when connection returns.");
      if (res.queued) {
        setTasksByPhase((prev) => ({
          ...prev,
          [phaseId]: (prev[phaseId] ?? []).map((t) => t.id === task.id ? {
            ...t,
            title: patch.title ?? t.title,
            description: (patch.description ?? t.description) ?? null,
            priority: (patch.priority ?? t.priority) as TaskPriority,
            status: (patch.status ?? t.status) as TaskStatus,
            dueDate: (patch.dueDate ?? t.dueDate) ?? null,
          } : t),
        }));
        return;
      }
      await reload();
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to update task"); }
  }

  async function saveTaskDetails(phaseId: string, task: Task) {
    if (!editingTaskTitle.trim()) return;
    await updateTask(phaseId, task, { title: editingTaskTitle, description: editingTaskDescription || undefined });
    setEditingTaskId(null);
  }

  async function deletePhase(phaseId: string) {
    const accepted = await confirm({
      title: "Delete this phase?",
      description: "All tasks in this phase will also be deleted. This cannot be undone.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!accepted) return;
    try {
      const res = await api.deletePhase(projectId, phaseId);
      markQueued(res, "Phase delete saved offline. It will sync when connection returns.");
      if (res.queued) {
        setPhases((prev) => prev.filter((p) => p.id !== phaseId));
        setTasksByPhase((prev) => { const next = { ...prev }; delete next[phaseId]; return next; });
        return;
      }
      await reload();
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to delete phase"); }
  }
  async function deleteTask(phaseId: string, taskId: string) {
    const accepted = await confirm({
      title: "Delete this task?",
      description: "The task will be permanently removed.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!accepted) return;
    try {
      const res = await api.deleteTask(projectId, phaseId, taskId);
      markQueued(res, "Task delete saved offline. It will sync when connection returns.");
      if (res.queued) {
        setTasksByPhase((prev) => ({ ...prev, [phaseId]: (prev[phaseId] ?? []).filter((t) => t.id !== taskId) }));
        return;
      }
      await reload();
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to delete task"); }
  }

  const totalVisibleTasks = useMemo(() => phases.reduce((acc, ph) => acc + (filteredTasksByPhase[ph.id]?.length ?? 0), 0), [phases, filteredTasksByPhase]);

  return (
    <AppShell
      title={project?.name ?? "Project"}
      description={project ? "Manage phases and tasks for this project." : "Loading project..."}
      actions={
        <div className="flex items-center gap-2">
          <Link href="/projects" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}><ArrowLeft className="size-4" />Projects</Link>
          <Button variant="outline" size="sm" onClick={() => setEditingProject((v) => !v)} disabled={!project}>
            <Pencil className="size-4" />{editingProject ? "Close" : "Edit"}
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {error && <Card className="border-destructive/30"><CardContent className="py-4 text-sm text-destructive">{error}</CardContent></Card>}
        {notice && <Card className="border-warning/30 bg-warning/5"><CardContent className="py-4 text-sm text-warning">{notice}</CardContent></Card>}
        {isOfflineView && <Card className="border-warning/30 bg-warning/5"><CardContent className="py-4 text-sm text-warning">Showing cached data (offline or server unreachable). Changes will be queued and synced when connection returns.</CardContent></Card>}

        {project && (
          <Card>
            <CardContent className="space-y-4 py-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold tracking-tight text-foreground">{project.name}</h2>
                    <ProjectStatusPicker
                      label={`Status for ${project.name}`}
                      value={project.status}
                      onChange={(nextStatus) => void changeProjectStatus(nextStatus)}
                      disabled={statusSaving}
                    />
                  </div>
                  {project.description && <p className="max-w-3xl text-sm text-muted-foreground">{project.description}</p>}
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span>{project.doneTasks}/{project.totalTasks} tasks done</span>
                    <span>{phases.length} phase{phases.length === 1 ? "" : "s"}</span>
                  </div>
                </div>
                <div className="min-w-[220px] space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium text-foreground">{project.progressPercent}%</span>
                  </div>
                  <Progress value={project.progressPercent} />
                </div>
              </div>

              {editingProject && (
                <div className="grid gap-3 border-t border-border/60 pt-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="projectName">Project name</Label>
                    <Input id="projectName" value={projectName} onChange={(e) => setProjectName(e.target.value)} maxLength={120} placeholder="Project name" />
                  </div>
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <ProjectStatusPicker
                      label="Project status"
                      value={projectStatus}
                      onChange={setProjectStatus}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="projectDescription">Description</Label>
                    <Input id="projectDescription" value={projectDescription} onChange={(e) => setProjectDescription(e.target.value)} maxLength={4000} placeholder="Description" />
                  </div>
                  <div className="flex gap-2 md:col-span-2">
                    <Button onClick={() => void saveProject()} disabled={!projectName.trim()}><Save className="size-4" />Save project</Button>
                    <Button variant="outline" onClick={() => { setEditingProject(false); setProjectName(project.name); setProjectDescription(project.description ?? ""); setProjectStatus(project.status); }}>Cancel</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Add phase</CardTitle>
              <CardDescription>Phases group tasks inside this project.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-3" onSubmit={createPhase}>
                <div className="space-y-2">
                  <Label htmlFor="phaseName">Phase name</Label>
                  <Input id="phaseName" value={phaseName} onChange={(e) => setPhaseName(e.target.value)} placeholder="e.g. Backend foundation" required maxLength={120} />
                </div>
                <Button type="submit" className="w-full"><Plus className="size-4" />Add phase</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Task filters</CardTitle>
              <CardDescription>Filter tasks across all phases. Showing {totalVisibleTasks} matching task{totalVisibleTasks === 1 ? "" : "s"}.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="taskQuery">Search</Label>
                <Input id="taskQuery" placeholder="Search tasks..." value={taskQuery} onChange={(e) => setTaskQuery(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="taskStatusFilter">Status</Label>
                <NativeSelect id="taskStatusFilter" value={taskStatusFilter} onChange={(e) => setTaskStatusFilter(e.target.value as "ALL" | TaskStatus)}>
                  <option value="ALL">All statuses</option>
                  {taskStatuses.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                </NativeSelect>
              </div>
              <div className="space-y-2">
                <Label htmlFor="taskPriorityFilter">Priority</Label>
                <NativeSelect id="taskPriorityFilter" value={taskPriorityFilter} onChange={(e) => setTaskPriorityFilter(e.target.value as "ALL" | TaskPriority)}>
                  <option value="ALL">All priorities</option>
                  {priorities.map((p) => <option key={p} value={p}>{p}</option>)}
                </NativeSelect>
              </div>
            </CardContent>
          </Card>
        </div>

        {loading ? <Card><CardContent className="py-8 text-sm text-muted-foreground">Loading project...</CardContent></Card> : null}

        <div className="space-y-4">
          {phases.map((phase, index) => {
            const form = newTask[phase.id] ?? { title: "", priority: "MEDIUM" as TaskPriority, status: "TODO" as TaskStatus, dueDate: "" };
            const tasks = filteredTasksByPhase[phase.id] ?? [];
            const editingPhase = editingPhaseId === phase.id;
            return (
              <Card key={phase.id}>
                <CardHeader className="gap-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-3">
                      {editingPhase ? (
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <Input value={editingPhaseName} onChange={(e) => setEditingPhaseName(e.target.value)} maxLength={120} />
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => void savePhaseName(phase)}><Save className="size-4" />Save</Button>
                            <Button size="sm" variant="outline" onClick={() => setEditingPhaseId(null)}><X className="size-4" />Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <CardTitle>{phase.name}</CardTitle>
                            <Badge variant="secondary">{phase.doneTasks}/{phase.totalTasks} done</Badge>
                          </div>
                          <CardDescription>Phase {index + 1} of {phases.length}</CardDescription>
                        </div>
                      )}
                      <div className="max-w-md space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Progress</span>
                          <span>{phase.progressPercent}%</span>
                        </div>
                        <Progress value={phase.progressPercent} />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!editingPhase && <Button variant="ghost" size="sm" onClick={() => { setEditingPhaseId(phase.id); setEditingPhaseName(phase.name); }}><Pencil className="size-4" />Rename</Button>}
                      <Button variant="ghost" size="icon-sm" onClick={() => void movePhase(index, -1)} disabled={index === 0} aria-label="Move phase up"><ChevronUp className="size-4" /></Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => void movePhase(index, 1)} disabled={index === phases.length - 1} aria-label="Move phase down"><ChevronDown className="size-4" /></Button>
                      <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => void deletePhase(phase.id)}><Trash2 className="size-4" />Delete</Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-lg border border-border/70 bg-background/20 p-3">
                    <div className="grid gap-2 lg:grid-cols-[1fr_140px_150px_160px_auto]">
                      <Input placeholder="New task title" value={form.title} onChange={(e) => setNewTask((s) => ({ ...s, [phase.id]: { ...form, title: e.target.value } }))} />
                      <NativeSelect value={form.priority} onChange={(e) => setNewTask((s) => ({ ...s, [phase.id]: { ...form, priority: e.target.value as TaskPriority } }))}>
                        {priorities.map((p) => <option key={p} value={p}>{p}</option>)}
                      </NativeSelect>
                      <NativeSelect value={form.status} onChange={(e) => setNewTask((s) => ({ ...s, [phase.id]: { ...form, status: e.target.value as TaskStatus } }))}>
                        {taskStatuses.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                      </NativeSelect>
                      <Input type="date" value={form.dueDate} onChange={(e) => setNewTask((s) => ({ ...s, [phase.id]: { ...form, dueDate: e.target.value } }))} />
                      <Button onClick={() => void createTask(phase.id)}><Plus className="size-4" />Add task</Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {tasks.length === 0 ? (
                      <div className="rounded-lg border border-dashed p-6 text-center">
                        <div className="mx-auto mb-2 flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground"><ListTodo className="size-4" /></div>
                        <p className="text-sm font-medium text-foreground">No tasks match</p>
                        <p className="mt-1 text-xs text-muted-foreground">Add a task or adjust filters.</p>
                      </div>
                    ) : tasks.map((task) => (
                      <div key={task.id} className="rounded-lg border border-border/80 p-3 transition-colors hover:bg-muted/10">
                        <div className="grid gap-3 lg:grid-cols-[1fr_140px_150px_170px_auto] lg:items-start">
                          <div className="space-y-2">
                            {editingTaskId === task.id ? (
                              <div className="space-y-2">
                                <Input value={editingTaskTitle} onChange={(e) => setEditingTaskTitle(e.target.value)} maxLength={200} placeholder="Task title" />
                                <Input value={editingTaskDescription} onChange={(e) => setEditingTaskDescription(e.target.value)} maxLength={4000} placeholder="Description (optional)" />
                                <div className="flex gap-2">
                                  <Button size="sm" onClick={() => void saveTaskDetails(phase.id, task)}><Save className="size-4" />Save</Button>
                                  <Button size="sm" variant="outline" onClick={() => setEditingTaskId(null)}>Cancel</Button>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-medium text-foreground">{task.title}</p>
                                  <Badge variant={taskStatusVariant(task.status)}>{task.status.replace("_", " ")}</Badge>
                                  <Badge variant={priorityVariant(task.priority)}>{task.priority}</Badge>
                                </div>
                                {task.description && <p className="text-sm text-muted-foreground">{task.description}</p>}
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <Calendar className="size-3.5" />
                                  <span>{task.dueDate ? `Due ${task.dueDate}` : "No due date"}</span>
                                </div>
                              </div>
                            )}
                          </div>
                          <NativeSelect value={task.priority} onChange={(e) => void updateTask(phase.id, task, { priority: e.target.value as TaskPriority })} aria-label="Task priority">
                            {priorities.map((p) => <option key={p} value={p}>{p}</option>)}
                          </NativeSelect>
                          <NativeSelect value={task.status} onChange={(e) => void updateTask(phase.id, task, { status: e.target.value as TaskStatus })} aria-label="Task status">
                            {taskStatuses.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                          </NativeSelect>
                          <Input type="date" value={task.dueDate ?? ""} onChange={(e) => void updateTask(phase.id, task, { dueDate: e.target.value || null })} aria-label="Due date" />
                          <div className="flex flex-wrap gap-1">
                            {editingTaskId !== task.id && (
                              <Button size="sm" variant="ghost" onClick={() => { setEditingTaskId(task.id); setEditingTaskTitle(task.title); setEditingTaskDescription(task.description ?? ""); }}>
                                <Pencil className="size-4" />Edit
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => void deleteTask(phase.id, task.id)}>
                              <Trash2 className="size-4" />Delete
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {!loading && phases.length === 0 && (
            <Card>
              <CardContent className="py-10 text-center">
                <p className="text-sm font-medium text-foreground">No phases yet</p>
                <p className="mt-1 text-sm text-muted-foreground">Add a phase to start organizing tasks in this project.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
      {confirmDialog}
    </AppShell>
  );
}
