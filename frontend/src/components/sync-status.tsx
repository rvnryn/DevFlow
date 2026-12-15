"use client";

import { useEffect, useState } from "react";
import { CloudOff, RefreshCw } from "lucide-react";

import { useConfirm } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { QueuedMutation } from "@/lib/offline-queue";

export function SyncStatus() {
  const [pending, setPending] = useState(0);
  const [items, setItems] = useState<QueuedMutation[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const { confirm, confirmDialog } = useConfirm();

  async function refreshPending() {
    try {
      const queued = await api.listQueuedMutations();
      setItems(queued);
      setPending(queued.length);
    } catch {
      // ignore
    }
  }

  async function syncNow() {
    if (syncing) return;
    setSyncing(true);
    setMessage(null);
    try {
      const res = await api.syncQueuedMutations();
      const queued = await api.listQueuedMutations();
      setItems(queued);
      setPending(res.remaining);
      const parts: string[] = [];
      if (res.synced > 0) parts.push(`Synced ${res.synced}`);
      if (res.dropped > 0) parts.push(`Dropped ${res.dropped} invalid`);
      if (res.authRequired) parts.push("Sign in required to sync");
      if (parts.length === 0) parts.push(res.remaining > 0 ? "Still offline." : "All changes synced.");
      setMessage(parts.join(". ") + (parts[0].endsWith(".") ? "" : "."));
      if (res.synced > 0) window.location.reload();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Sync failed");
      await refreshPending();
    } finally {
      setSyncing(false);
    }
  }

  async function clearQueue() {
    const accepted = await confirm({
      title: "Discard pending changes?",
      description: "All queued offline changes will be permanently removed.",
      confirmLabel: "Discard",
      destructive: true,
    });
    if (!accepted) return;
    await api.clearQueuedMutations();
    setItems([]);
    setPending(0);
    setMessage("Pending offline changes discarded.");
  }

  useEffect(() => {
    const t = window.setTimeout(() => { void refreshPending(); }, 0);
    const onOnline = () => { void syncNow(); };
    const onFocus = () => { void refreshPending(); };
    window.addEventListener("online", onOnline);
    window.addEventListener("focus", onFocus);
    const id = window.setInterval(() => { void refreshPending(); }, 5000);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("focus", onFocus);
      window.clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (pending === 0 && !message) return <>{confirmDialog}</>;

  return (
    <>
      <div className="fixed bottom-4 right-4 z-50 w-[min(24rem,calc(100vw-2rem))] rounded-xl border border-border bg-card/95 p-3 backdrop-blur">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-md bg-warning/10 p-1.5 text-warning">
            <CloudOff className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground">{pending > 0 ? `${pending} pending change${pending === 1 ? "" : "s"}` : "Sync status"}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{message ?? "Changes will sync when connection returns."}</p>
          </div>
        </div>
        {pending > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => void syncNow()} disabled={syncing}>
              <RefreshCw className={cnIcon(syncing)} />
              {syncing ? "Syncing..." : "Sync now"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShowDetails((v) => !v)} disabled={syncing}>{showDetails ? "Hide" : "Details"}</Button>
            <Button size="sm" variant="ghost" onClick={() => void clearQueue()} disabled={syncing}>Clear</Button>
          </div>
        )}
        {showDetails && pending > 0 && (
          <ul className="mt-3 max-h-40 space-y-1 overflow-auto border-t border-border/60 pt-2 text-xs text-muted-foreground">
            {items.map((item) => (
              <li key={item.id} className="truncate">• {item.label}</li>
            ))}
          </ul>
        )}
      </div>
      {confirmDialog}
    </>
  );
}

function cnIcon(spinning: boolean) {
  return spinning ? "size-4 animate-spin" : "size-4";
}
