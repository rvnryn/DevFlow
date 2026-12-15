"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search, Trash2, Pencil, ArrowUpRight } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { useConfirm } from "@/components/confirm-dialog";
import { ProjectStatusPicker } from "@/components/project-status-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import { api, type Project, type ProjectStatus } from "@/lib/api";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("PLANNING");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isOfflineView, setIsOfflineView] = useState(false);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"updated" | "name" | "progress">("updated");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editStatus, setEditStatus] = useState<ProjectStatus>("PLANNING");
  const [savingId, setSavingId] = useState<string | null>(null);
  const { confirm, confirmDialog } = useConfirm();

  async function load(nextIncludeArchived = includeArchived) {
    setError(null);
    try {
      const res = await api.listProjectsCached(nextIncludeArchived);
      setProjects(res.data);
      setIsOfflineView(res.fromCache);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load projects");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.listProjectsCached(false);
        if (active) {
          setProjects(res.data);
          setIsOfflineView(res.fromCache);
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Failed to load projects");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const visibleProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = projects.filter((p) => !q || p.name.toLowerCase().includes(q) || (p.description ?? "").toLowerCase().includes(q));
    return filtered.sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "progress") return b.progressPercent - a.progressPercent || a.name.localeCompare(b.name);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [projects, query, sortBy]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const res = await api.createProject({ name, description: description || undefined, status });
      setName("");
      setDescription("");
      setStatus("PLANNING");
      if (res.queued) {
        setNotice("Project saved offline. It will sync when connection returns.");
        return;
      }
      setLoading(true);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create project");
    }
  }

  function startEdit(p: Project) {
    setEditingId(p.id);
    setEditName(p.name);
    setEditDescription(p.description ?? "");
    setEditStatus(p.status);
  }

  async function saveEdit(projectId: string) {
    setSavingId(projectId);
    setError(null);
    setNotice(null);
    try {
      const res = await api.updateProject(projectId, { name: editName, description: editDescription || undefined, status: editStatus });
      if (res.queued) {
        setNotice("Update saved offline. It will sync when connection returns.");
        setProjects((prev) => prev.map((p) => p.id === projectId ? { ...p, name: editName, description: editDescription || null, status: editStatus } : p));
        setEditingId(null);
        return;
      }
      setEditingId(null);
      setLoading(true);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update project");
    } finally {
      setSavingId(null);
    }
  }

  async function changeProjectStatus(project: Project, nextStatus: ProjectStatus) {
    if (project.status === nextStatus) return;
    setSavingId(project.id);
    setError(null);
    setNotice(null);
    try {
      const res = await api.updateProject(project.id, {
        name: project.name,
        description: project.description ?? undefined,
        status: nextStatus,
      });
      const updatedProject = res.data ?? { ...project, status: nextStatus };
      setProjects((prev) => prev
        .map((item) => item.id === project.id ? updatedProject : item)
        .filter((item) => includeArchived || item.status !== "ARCHIVED"));
      if (res.queued) {
        setNotice("Status change saved offline. It will sync when connection returns.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update project status");
    } finally {
      setSavingId(null);
    }
  }

  async function onDelete(id: string) {
    const accepted = await confirm({
      title: "Delete this project?",
      description: "Its phases and tasks will also be deleted. This cannot be undone.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!accepted) return;
    setError(null);
    setNotice(null);
    try {
      const res = await api.deleteProject(id);
      if (res.queued) {
        setNotice("Delete saved offline. It will sync when connection returns.");
        setProjects((prev) => prev.filter((p) => p.id !== id));
        return;
      }
      setLoading(true);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete project");
    }
  }

  return (
    <AppShell
      title="Projects"
      description="Create, organize, and track your work across projects."
    >
      <div className="space-y-6">
        {error && <Card className="border-destructive/30"><CardContent className="py-4 text-sm text-destructive">{error}</CardContent></Card>}
        {notice && <Card className="border-warning/30 bg-warning/5"><CardContent className="py-4 text-sm text-warning">{notice}</CardContent></Card>}
        {isOfflineView && <Card className="border-warning/30 bg-warning/5"><CardContent className="py-4 text-sm text-warning">Showing cached data (offline or server unreachable).</CardContent></Card>}

        <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Create project</CardTitle>
              <CardDescription>Start a new project workspace.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={onCreate}>
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} placeholder="e.g. DevFlow MVP" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} placeholder="What is this project about?" />
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <ProjectStatusPicker label="New project status" value={status} onChange={setStatus} />
                </div>
                <Button type="submit" className="w-full"><Plus className="size-4" />Create project</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <CardTitle>Your projects</CardTitle>
                  <CardDescription>{includeArchived ? "Including archived projects." : "Archived projects are hidden."}</CardDescription>
                </div>
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <input type="checkbox" className="size-4 rounded border-input bg-transparent accent-[var(--primary)]" checked={includeArchived} onChange={(e) => { const v = e.target.checked; setIncludeArchived(v); setLoading(true); void load(v); }} />
                  Show archived
                </label>
              </div>
              <div className="grid gap-2 sm:grid-cols-[1fr_180px]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input className="pl-9" placeholder="Search projects..." value={query} onChange={(e) => setQuery(e.target.value)} />
                </div>
                <NativeSelect value={sortBy} onChange={(e) => setSortBy(e.target.value as "updated" | "name" | "progress")}>
                  <option value="updated">Sort: Recently updated</option>
                  <option value="name">Sort: Name</option>
                  <option value="progress">Sort: Progress</option>
                </NativeSelect>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {loading ? <p className="text-sm text-muted-foreground">Loading projects...</p> : null}
              {!loading && visibleProjects.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center">
                  <p className="text-sm font-medium text-foreground">No projects found</p>
                  <p className="mt-1 text-sm text-muted-foreground">{query ? "Try a different search or filter." : "Create your first project to get started."}</p>
                </div>
              ) : null}
              {visibleProjects.map((p) => {
                const editing = editingId === p.id;
                return (
                  <div key={p.id} className="rounded-lg border border-border/80 p-4 transition-colors hover:bg-muted/20">
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1 space-y-2">
                          {editing ? (
                            <div className="space-y-3">
                              <Input value={editName} onChange={(e) => setEditName(e.target.value)} maxLength={120} placeholder="Project name" />
                              <Input value={editDescription} onChange={(e) => setEditDescription(e.target.value)} maxLength={4000} placeholder="Description" />
                              <ProjectStatusPicker
                                label={`Status for ${editName || "project"}`}
                                value={editStatus}
                                onChange={setEditStatus}
                              />
                            </div>
                          ) : (
                            <>
                              <div className="flex flex-wrap items-center gap-2">
                                <Link href={`/projects/${p.id}`} className="font-medium text-foreground hover:text-primary">{p.name}</Link>
                                <ProjectStatusPicker
                                  label={`Status for ${p.name}`}
                                  value={p.status}
                                  onChange={(nextStatus) => void changeProjectStatus(p, nextStatus)}
                                  disabled={savingId === p.id}
                                />
                              </div>
                              {p.description && <p className="text-sm text-muted-foreground">{p.description}</p>}
                              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                <span>{p.doneTasks}/{p.totalTasks} tasks done</span>
                                <span>{p.progressPercent}%</span>
                              </div>
                              <Progress value={p.progressPercent} />
                            </>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 sm:justify-end">
                          {editing ? (
                            <>
                              <Button size="sm" onClick={() => void saveEdit(p.id)} disabled={savingId === p.id || !editName.trim()}>Save</Button>
                              <Button variant="outline" size="sm" onClick={() => setEditingId(null)} disabled={savingId === p.id}>Cancel</Button>
                            </>
                          ) : (
                            <>
                              <Link href={`/projects/${p.id}`} className="inline-flex"><Button variant="outline" size="sm"><ArrowUpRight className="size-4" />Open</Button></Link>
                              <Button variant="ghost" size="sm" onClick={() => startEdit(p)}><Pencil className="size-4" />Edit</Button>
                              <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => void onDelete(p.id)}><Trash2 className="size-4" />Delete</Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
      {confirmDialog}
    </AppShell>
  );
}
