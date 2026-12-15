import Link from "next/link";
import { ArrowRight, Command, CheckCircle2, FolderKanban, Layers3 } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const features = [
  { icon: FolderKanban, title: "Projects & phases", desc: "Structure work clearly from project to phase to task." },
  { icon: CheckCircle2, title: "Task tracking", desc: "Track status, priority, due dates, and completion." },
  { icon: Layers3, title: "Progress visibility", desc: "See progress roll up automatically across your workspace." },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-8">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg border border-border bg-card text-primary">
              <Command className="size-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight">DevFlow</span>
          </div>
          <Link href="/login" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>Sign in</Link>
        </header>

        <div className="grid flex-1 items-center gap-10 py-16 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="space-y-6">
            <p className="inline-flex items-center rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
              Personal developer workspace
            </p>
            <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
              Plan projects. Ship tasks. Stay in flow.
            </h1>
            <p className="max-w-xl text-base leading-7 text-muted-foreground">
              DevFlow helps you organize projects, phases, and tasks in one calm, focused workspace built for developers.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/login" className={cn(buttonVariants({ size: "lg" }))}>
                Open DevFlow <ArrowRight className="size-4" />
              </Link>
              <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
                Go to dashboard
              </Link>
            </div>
          </section>

          <Card className="border-border/80 bg-card/80">
            <CardContent className="space-y-4 py-6">
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">Built for focused execution</p>
                <p className="text-sm text-muted-foreground">A clean system for managing real development work.</p>
              </div>
              <div className="space-y-3">
                {features.map((f) => {
                  const Icon = f.icon;
                  return (
                    <div key={f.title} className="flex gap-3 rounded-lg border border-border/70 bg-background/40 p-3">
                      <div className="mt-0.5 rounded-md bg-primary/10 p-2 text-primary">
                        <Icon className="size-4" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{f.title}</p>
                        <p className="text-sm text-muted-foreground">{f.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
