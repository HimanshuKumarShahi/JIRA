import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthError } from "@/lib/permissions";
import { getProjectBoardData, getProjectHeaderData } from "@/lib/queries";
import { AppShell } from "@/components/layout/AppSidebar";
import { AccessDenied } from "@/components/shared/access-denied";
import { BoardContainer } from "@/components/kanban/BoardContainer";
import { Skeleton } from "@/components/ui/skeleton";

function BoardSkeleton() {
  return (
    <div className="flex min-h-screen w-full">
      <div className="hidden w-[60px] shrink-0 border-r border-border bg-sidebar md:block" />
      <div className="flex-1 space-y-6 p-6">
        <div className="space-y-2 border-b border-border pb-4">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-[500px] w-full rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

async function loadBoardPageData(projectId: string) {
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

async function ProjectBoardLoader({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const result = await loadBoardPageData(projectId);

  if (result.status === "unauthorized") {
    redirect("/login");
  }
  if (result.status === "forbidden") {
    return (
      <AccessDenied
        title="Project access denied"
        message="You are not a member of this project. Ask a project admin or manager to invite you."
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
      <BoardContainer
        project={result.header.project}
        initialTasks={result.tasks}
        members={result.members}
        workspaceUsers={result.workspaceUsers}
        currentUser={result.header.session.user}
      />
    </AppShell>
  );
}

export default function ProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  return (
    <Suspense fallback={<BoardSkeleton />}>
      <ProjectBoardLoader params={params} />
    </Suspense>
  );
}
