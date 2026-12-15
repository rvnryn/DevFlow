"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, FolderKanban, Settings, Menu, X, Search, Command } from "lucide-react";

import { LogoutButton } from "@/components/logout-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/settings", label: "Settings", icon: Settings },
];

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="space-y-1">
      {nav.map((item) => {
        const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              active
                ? "bg-sidebar-accent text-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground"
            )}
          >
            <Icon className="size-4" />
            <span>{item.label}</span>
            {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <div className="flex min-h-screen w-full">
        <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar md:flex md:flex-col">
          <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-5">
            <div className="flex size-7 items-center justify-center rounded-md bg-primary/15 text-primary">
              <Command className="size-4" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-foreground">DevFlow</p>
              <p className="text-[11px] text-muted-foreground">Developer workspace</p>
            </div>
          </div>
          <div className="flex-1 px-3 py-4">
            <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/80">Workspace</p>
            <NavLinks pathname={pathname} />
          </div>
          <div className="border-t border-sidebar-border p-4">
            <div className="rounded-lg border border-sidebar-border bg-background/40 p-3">
              <p className="text-xs font-medium text-foreground">Personal plan</p>
              <p className="mt-1 text-xs text-muted-foreground">Projects, phases, and tasks in one place.</p>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur">
            <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
              <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
                <Menu className="size-4" />
              </Button>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>DevFlow</span>
                  <span className="text-muted-foreground/50">/</span>
                  <span className="truncate text-foreground/80">{title}</span>
                </div>
                <h1 className="truncate text-sm font-medium text-foreground sm:text-base">{title}</h1>
              </div>
              <div className="hidden items-center gap-2 sm:flex">
                <Link href="/projects" className="hidden items-center gap-2 rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:inline-flex">
                  <Search className="size-4" />
                  <span>Search projects</span>
                </Link>
                {actions}
                <LogoutButton />
              </div>
              <div className="sm:hidden">{actions}</div>
            </div>
            {description ? (
              <div className="border-t border-border/50 px-4 py-2 sm:px-6">
                <p className="text-sm text-muted-foreground">{description}</p>
              </div>
            ) : null}
          </header>

          {mobileOpen && (
            <div className="fixed inset-0 z-50 md:hidden">
              <button className="absolute inset-0 bg-black/50" aria-label="Close menu" onClick={() => setMobileOpen(false)} />
              <div className="absolute inset-y-0 left-0 w-72 border-r border-sidebar-border bg-sidebar p-4">
                <div className="mb-6 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex size-7 items-center justify-center rounded-md bg-primary/15 text-primary">
                      <Command className="size-4" />
                    </div>
                    <span className="text-sm font-semibold">DevFlow</span>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                    <X className="size-4" />
                  </Button>
                </div>
                <NavLinks pathname={pathname} onNavigate={() => setMobileOpen(false)} />
                <div className="mt-6 border-t border-sidebar-border pt-4">
                  <LogoutButton />
                </div>
              </div>
            </div>
          )}

          <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
