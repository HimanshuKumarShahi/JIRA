import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthError } from "@/lib/permissions";
import { getTeamDirectoryData } from "@/lib/queries";
import { AppShell } from "@/components/layout/AppSidebar";
import { AccessDenied } from "@/components/shared/access-denied";
import { TeamDirectoryClient } from "@/components/team/TeamDirectoryClient";
import { Skeleton } from "@/components/ui/skeleton";

function TeamSkeleton() {
  return (
    <div className="flex min-h-screen w-full">
      <div className="hidden w-[248px] shrink-0 border-r border-border bg-sidebar md:block" />
      <div className="flex-1 space-y-6 p-6">
        <Skeleton className="h-16 w-80" />
        <Skeleton className="h-80 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}

async function loadTeamData() {
  try {
    const data = await getTeamDirectoryData();
    return { status: "ok" as const, data };
  } catch (error) {
    if (error instanceof AuthError && error.status === 401) {
      return { status: "unauthorized" as const };
    }
    if (error instanceof AuthError && error.status === 403) {
      return { status: "forbidden" as const };
    }
    throw error;
  }
}

async function TeamLoader() {
  const result = await loadTeamData();
  if (result.status === "unauthorized") {
    redirect("/login");
  }
  if (result.status === "forbidden") {
    return (
      <AccessDenied
        title="Admin or Project Manager access required"
        message="Only Admins and Project Managers can view the global team workload and user directory."
      />
    );
  }

  return (
    <AppShell
      user={result.data.session.user}
      projects={result.data.navProjects}
      isLead
    >
      <TeamDirectoryClient
        directory={result.data.directory}
        currentUserId={result.data.session.user.id}
      />
    </AppShell>
  );
}

export default function TeamPage() {
  return (
    <Suspense fallback={<TeamSkeleton />}>
      <TeamLoader />
    </Suspense>
  );
}
