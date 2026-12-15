export type ApiUser = {
  id: string;
  email: string;
  displayName: string;
};

export type ProjectStatus = "PLANNING" | "ACTIVE" | "COMPLETED" | "ARCHIVED";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";
export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";

export type Project = {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  progressPercent: number;
  totalTasks: number;
  doneTasks: number;
  createdAt: string;
  updatedAt: string;
};

export type Phase = {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  position: number;
  progressPercent: number;
  totalTasks: number;
  doneTasks: number;
  createdAt: string;
  updatedAt: string;
};

export type Task = {
  id: string;
  phaseId: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DashboardSummary = {
  totalProjects: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  recentProjects: Project[];
  upcomingTasks: Array<{
    id: string; projectId: string; phaseId: string; projectName: string; phaseName: string;
    title: string; status: string; priority: string; dueDate: string | null;
  }>;
};

import { clearCached, clearCachedByPrefixes, getCached, setCached } from "@/lib/offline-cache";
import { clearMutations, enqueueMutation, listMutations, removeMutation } from "@/lib/offline-queue";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

async function ensureCsrfToken(): Promise<string> {
  const existing = getCookie("XSRF-TOKEN");
  if (existing) return existing;

  const res = await fetch(`${API_BASE}/api/auth/csrf`, {
    method: "GET",
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error("Failed to initialize CSRF token");
  }
  const data = (await res.json()) as { token?: string };
  return data.token ?? getCookie("XSRF-TOKEN") ?? "";
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = await ensureCsrfToken();
    if (csrf) headers.set("X-XSRF-TOKEN", csrf);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    method,
    headers,
    credentials: "include",
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const contentType = res.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json") ? await res.json() : await res.text();

  if (!res.ok) {
    const message =
      typeof payload === "object" && payload && "message" in payload
        ? String((payload as { message?: string }).message ?? "Request failed")
        : "Request failed";
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  return payload as T;
}

async function cachedGet<T>(key: string, path: string): Promise<{ data: T; fromCache: boolean; cachedAt: number | null }> {
  try {
    const data = await apiFetch<T>(path);
    await setCached(key, data);
    return { data, fromCache: false, cachedAt: Date.now() };
  } catch (err) {
    const cached = await getCached<T>(key);
    if (cached) return { data: cached.value, fromCache: true, cachedAt: cached.updatedAt };
    throw err;
  }
}

function isNetworkError(err: unknown) {
  return err instanceof TypeError || (err instanceof Error && /fetch|network|failed to fetch/i.test(err.message));
}

async function mutateOrQueue<T>(label: string, path: string, method: "POST" | "PUT" | "PATCH" | "DELETE", body?: unknown): Promise<{ queued: boolean; data?: T }> {
  try {
    const data = await apiFetch<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
    return { queued: false, data };
  } catch (err) {
    if (!isNetworkError(err)) throw err;
    await enqueueMutation({ label, path, method, body });
    return { queued: true };
  }
}

async function syncQueuedMutations() {
  const items = await listMutations();
  let synced = 0;
  let dropped = 0;
  for (const item of items) {
    try {
      await apiFetch(item.path, { method: item.method, body: item.body === undefined ? undefined : JSON.stringify(item.body) });
      await removeMutation(item.id);
      synced++;
    } catch (err) {
      if (isNetworkError(err)) break;
      const status = (err as Error & { status?: number }).status;
      // Auth/session issues: keep queue so user can sign in and retry.
      if (status === 401 || status === 403) {
        return { remaining: (await listMutations()).length, synced, dropped, authRequired: true };
      }
      // Client-side invalid/conflict requests would block the queue forever; drop and continue.
      if (status && status >= 400 && status < 500) {
        await removeMutation(item.id);
        dropped++;
        continue;
      }
      break; // server/unknown error: keep item for retry
    }
  }
  if (synced > 0) {
    await clearCachedByPrefixes(["projects:", "phases:", "tasks:", "dashboard:"]);
  }
  return { remaining: (await listMutations()).length, synced, dropped, authRequired: false };
}

export const api = {
  me: () => apiFetch<ApiUser>("/api/auth/me"),
  login: (input: { email: string; password: string }) =>
    apiFetch<ApiUser>("/api/auth/login", { method: "POST", body: JSON.stringify(input) }),
  register: (input: { email: string; password: string; displayName: string }) =>
    apiFetch<ApiUser>("/api/auth/register", { method: "POST", body: JSON.stringify(input) }),
  logout: async () => {
    await apiFetch<void>("/api/auth/logout", { method: "POST" });
    await clearCached();
    await clearMutations();
  },
  updateProfile: (input: { displayName: string }) =>
    apiFetch<ApiUser>("/api/auth/profile", { method: "PATCH", body: JSON.stringify(input) }),
  changePassword: (input: { currentPassword: string; newPassword: string }) =>
    apiFetch<void>("/api/auth/change-password", { method: "POST", body: JSON.stringify(input) }),

  listProjects: (includeArchived = false) =>
    apiFetch<Project[]>(`/api/projects?includeArchived=${includeArchived}`),
  listProjectsCached: (includeArchived = false) =>
    cachedGet<Project[]>(`projects:list:${includeArchived}`, `/api/projects?includeArchived=${includeArchived}`),
  createProject: (input: { name: string; description?: string; status?: ProjectStatus }) =>
    mutateOrQueue<Project>("Create project", "/api/projects", "POST", input),
  getProject: (id: string) => apiFetch<Project>(`/api/projects/${id}`),
  getProjectCached: (id: string) => cachedGet<Project>(`projects:get:${id}`, `/api/projects/${id}`),
  updateProject: (id: string, input: { name: string; description?: string; status?: ProjectStatus }) =>
    mutateOrQueue<Project>("Update project", `/api/projects/${id}`, "PUT", input),
  deleteProject: (id: string) => mutateOrQueue<void>("Delete project", `/api/projects/${id}`, "DELETE"),

  listPhases: (projectId: string) => apiFetch<Phase[]>(`/api/projects/${projectId}/phases`),
  listPhasesCached: (projectId: string) => cachedGet<Phase[]>(`phases:list:${projectId}`, `/api/projects/${projectId}/phases`),
  createPhase: (projectId: string, input: { name: string; description?: string }) =>
    mutateOrQueue<Phase>("Create phase", `/api/projects/${projectId}/phases`, "POST", input),
  updatePhase: (projectId: string, phaseId: string, input: { name: string; description?: string }) =>
    mutateOrQueue<Phase>("Update phase", `/api/projects/${projectId}/phases/${phaseId}`, "PUT", input),
  deletePhase: (projectId: string, phaseId: string) =>
    mutateOrQueue<void>("Delete phase", `/api/projects/${projectId}/phases/${phaseId}`, "DELETE"),
  reorderPhases: (projectId: string, phaseIds: string[]) =>
    mutateOrQueue<Phase[]>("Reorder phases", `/api/projects/${projectId}/phases/reorder`, "PUT", { phaseIds }),

  listTasks: (projectId: string, phaseId: string, params?: { status?: TaskStatus; priority?: TaskPriority }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set("status", params.status);
    if (params?.priority) q.set("priority", params.priority);
    const suffix = q.toString() ? `?${q.toString()}` : "";
    return apiFetch<Task[]>(`/api/projects/${projectId}/phases/${phaseId}/tasks${suffix}`);
  },
  listTasksCached: (projectId: string, phaseId: string, params?: { status?: TaskStatus; priority?: TaskPriority }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set("status", params.status);
    if (params?.priority) q.set("priority", params.priority);
    const suffix = q.toString() ? `?${q.toString()}` : "";
    const path = `/api/projects/${projectId}/phases/${phaseId}/tasks${suffix}`;
    return cachedGet<Task[]>(`tasks:list:${projectId}:${phaseId}:${q.toString()}`, path);
  },
  createTask: (projectId: string, phaseId: string, input: { title: string; description?: string; priority?: TaskPriority; status?: TaskStatus; dueDate?: string | null }) =>
    mutateOrQueue<Task>("Create task", `/api/projects/${projectId}/phases/${phaseId}/tasks`, "POST", input),
  updateTask: (projectId: string, phaseId: string, taskId: string, input: { title: string; description?: string; priority?: TaskPriority; status?: TaskStatus; dueDate?: string | null }) =>
    mutateOrQueue<Task>("Update task", `/api/projects/${projectId}/phases/${phaseId}/tasks/${taskId}`, "PUT", input),
  deleteTask: (projectId: string, phaseId: string, taskId: string) =>
    mutateOrQueue<void>("Delete task", `/api/projects/${projectId}/phases/${phaseId}/tasks/${taskId}`, "DELETE"),

  dashboardSummary: () => apiFetch<DashboardSummary>("/api/dashboard/summary"),
  dashboardSummaryCached: () => cachedGet<DashboardSummary>("dashboard:summary", "/api/dashboard/summary"),

  getPendingMutationCount: async () => (await listMutations()).length,
  listQueuedMutations: () => listMutations(),
  clearQueuedMutations: () => clearMutations(),
  syncQueuedMutations,
};
