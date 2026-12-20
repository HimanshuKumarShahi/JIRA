import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthError } from "@/lib/permissions";
import { getProjectBoardData, getProjectHeaderData } from "@/lib/queries";
import { AppShell } from "@/components/layout/AppSidebar";
import { AccessDenied } from "@/components/shared/access-denied";
import { IssuesListView } from "@/components/list/IssuesListView";
import { Skeleton } from "@/components/ui/skeleton";

function ListSkeleton() {
  return (
    <div className="flex min-h-screen w-full">
      <div className="hidden w-[60px] shrink-0 border-r border-border bg-sidebar md:block" />
      <div className="flex-1 space-y-6 p-6">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    </div>
  );
}

async function loadListPageData(projectId: string) {
  try {
    const header = await getProjectHeaderData(projectId);
    const { tasks, members, workspaceUsers } = await getProjectBoardData(projectId);
    return { status: "ok" as const, header, tasks, members, workspaceUsers };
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

async function ProjectListLoader({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const result = await loadListPageData(projectId);

  if (result.status === "unauthorized") {
    redirect("/login");
  }
  if (result.status === "forbidden") {
    return (
      <AccessDenied
        title="Project access denied"
        message="You are not a member of this project."
      />
    );
  }

  return (
    <AppShell
      user={result.header.session.user}
      projects={result.header.navProjects}
      activeProjectId={projectId}
      isLead={result.header.isLead}
    >
      <IssuesListView
        project={result.header.project}
        initialTasks={result.tasks}
        members={result.members}
        workspaceUsers={result.workspaceUsers}
        currentUser={result.header.session.user}
      />
    </AppShell>
  );
}

export default function ProjectListPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <ProjectListLoader params={params} />
    </Suspense>
  );
}
