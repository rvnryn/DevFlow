"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FolderKanban, CheckCircle2, Clock3, AlertCircle, ArrowUpRight } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { buttonVariants } from "@/components/ui/button";
import { api, type ApiUser, type DashboardSummary } from "@/lib/api";
import { cn } from "@/lib/utils";

function projectStatusVariant(status: string) {
  switch (status) {
    case "ACTIVE": return "info" as const;
    case "COMPLETED": return "success" as const;
    case "ARCHIVED": return "secondary" as const;
    default: return "warning" as const;
  }
}

function taskStatusVariant(status: string) {
  switch (status) {
    case "DONE": return "success" as const;
    case "IN_PROGRESS": return "info" as const;
    default: return "secondary" as const;
  }
}

function priorityVariant(priority: string) {
  switch (priority) {
    case "HIGH": return "danger" as const;
    case "MEDIUM": return "warning" as const;
    default: return "secondary" as const;
  }
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [user, setUser] = useState<ApiUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOfflineView, setIsOfflineView] = useState(false);

  useEffect(() => {
    Promise.allSettled([api.dashboardSummaryCached(), api.me()])
      .then(([summaryRes, meRes]) => {
        if (summaryRes.status === "fulfilled") {
          setData(summaryRes.value.data);
          setIsOfflineView(summaryRes.value.fromCache);
        } else {
          const e = summaryRes.reason;
          setError(e instanceof Error ? e.message : "Failed to load dashboard");
        }
        if (meRes.status === "fulfilled") setUser(meRes.value);
      })
      .finally(() => setLoading(false));
  }, []);

  const stats = data
    ? [
        { label: "Projects", value: data.totalProjects, icon: FolderKanban, note: "Active workspace projects" },
        { label: "Completed", value: data.completedTasks, icon: CheckCircle2, note: "Tasks finished" },
        { label: "In progress", value: data.inProgressTasks, icon: Clock3, note: "Currently moving" },
        { label: "Pending", value: data.pendingTasks, icon: AlertCircle, note: "Waiting to start" },
      ]
    : [];

  const completionRate = data && data.totalTasks > 0 ? Math.round((data.completedTasks / data.totalTasks) * 100) : 0;

  return (
    <AppShell
      title="Dashboard"
      description="Overview of your projects, progress, and upcoming work."
    >
      {loading && <Card><CardContent className="py-8 text-sm text-muted-foreground">Loading dashboard...</CardContent></Card>}
      {error && (
        <Card className="border-destructive/30">
          <CardContent className="py-6 text-sm text-destructive">
            {error} {error.includes("Unauthorized") ? <Link className="ml-1 underline" href="/login">Sign in</Link> : null}
          </CardContent>
        </Card>
      )}
      {isOfflineView && (
        <Card className="mb-4 border-warning/30 bg-warning/5">
          <CardContent className="py-4 text-sm text-warning">Showing cached data (offline or server unreachable).</CardContent>
        </Card>
      )}

      {data && (
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <CardContent className="flex flex-col gap-5 py-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1.5">
                <p className="text-sm text-muted-foreground">Welcome back{user?.displayName ? `, ${user.displayName}` : ""}</p>
                <h2 className="text-2xl font-semibold tracking-tight text-foreground">Your workspace is on track</h2>
                <p className="max-w-2xl text-sm text-muted-foreground">
                  You have {data.totalProjects} project{data.totalProjects === 1 ? "" : "s"} and {data.totalTasks} task{data.totalTasks === 1 ? "" : "s"} in DevFlow.
                </p>
              </div>
              <div className="min-w-[220px] space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Overall completion</span>
                  <span className="font-medium text-foreground">{completionRate}%</span>
                </div>
                <Progress value={completionRate} />
                <p className="text-xs text-muted-foreground">{data.completedTasks} of {data.totalTasks} tasks completed</p>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <Card key={stat.label}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardDescription>{stat.label}</CardDescription>
                      <div className="rounded-md bg-muted p-1.5 text-muted-foreground">
                        <Icon className="size-4" />
                      </div>
                    </div>
                    <CardTitle className="text-2xl">{stat.value}</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-xs text-muted-foreground">{stat.note}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle>Recent projects</CardTitle>
                  <CardDescription>Active projects you updated recently.</CardDescription>
                </div>
                <Link href="/projects" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
                  View all <ArrowUpRight className="size-4" />
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.recentProjects.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-8 text-center">
                    <p className="text-sm font-medium text-foreground">No projects yet</p>
                    <p className="mt-1 text-sm text-muted-foreground">Create your first project to start tracking work.</p>
                    <Link href="/projects" className={cn(buttonVariants({ size: "sm", className: "mt-4" }))}>Create project</Link>
                  </div>
                ) : data.recentProjects.map((p) => (
                  <Link key={p.id} href={`/projects/${p.id}`} className="block rounded-lg border border-border/80 p-4 transition-colors hover:bg-muted/30">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate font-medium text-foreground">{p.name}</p>
                          <Badge variant={projectStatusVariant(p.status)}>{p.status}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{p.doneTasks}/{p.totalTasks} tasks done</p>
                      </div>
                      <span className="text-sm font-medium text-muted-foreground">{p.progressPercent}%</span>
                    </div>
                    <div className="mt-3">
                      <Progress value={p.progressPercent} />
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Upcoming tasks</CardTitle>
                <CardDescription>Tasks with due dates that are not done.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.upcomingTasks.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-8 text-center">
                    <p className="text-sm font-medium text-foreground">No upcoming tasks</p>
                    <p className="mt-1 text-sm text-muted-foreground">Tasks with due dates will appear here.</p>
                  </div>
                ) : data.upcomingTasks.map((t) => (
                  <div key={t.id} className="rounded-lg border border-border/80 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{t.title}</p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">{t.projectName} / {t.phaseName}</p>
                      </div>
                      <Badge variant={priorityVariant(t.priority)}>{t.priority}</Badge>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <p className="text-xs text-muted-foreground">Due {t.dueDate ?? "—"}</p>
                      <Badge variant={taskStatusVariant(t.status)}>{t.status.replace("_", " ")}</Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
