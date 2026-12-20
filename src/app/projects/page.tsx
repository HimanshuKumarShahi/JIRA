import { Suspense } from "react";
import { getDashboardData } from "@/lib/queries";
import { AppShell } from "@/components/layout/AppSidebar";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { Skeleton } from "@/components/ui/skeleton";

function ProjectsSkeleton() {
  return (
    <div className="flex min-h-screen w-full">
      <div className="hidden w-[248px] shrink-0 border-r border-border bg-sidebar md:block" />
      <div className="flex-1 p-6">
        <div className="mx-auto max-w-[1440px] space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-4 w-80" />
            </div>
            <Skeleton className="h-9 w-36" />
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-80 w-full rounded-xl" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-56 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

async function ProjectsLoader() {
  const data = await getDashboardData();

  const navProjects = data.projects.map((p) => ({
    id: p.id,
    name: p.name,
    key: p.key,
    role: p.role,
  }));

  return (
    <AppShell
      user={data.session.user}
      projects={navProjects}
      isLead={data.isLead}
    >
      <DashboardClient data={data} />
    </AppShell>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<ProjectsSkeleton />}>
      <ProjectsLoader />
    </Suspense>
  );
}
