import { Suspense } from "react";

import ProjectDetailClient from "./project-detail-client";

export default function ProjectDetailPage() {
  return (
    <Suspense fallback={<main className="min-h-screen w-full px-6 py-10"><p className="text-sm text-muted-foreground">Loading project...</p></main>}>
      <ProjectDetailClient />
    </Suspense>
  );
}
