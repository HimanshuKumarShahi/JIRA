import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthError } from "@/lib/permissions";
import { getProjectHeaderData, getProjectMembers } from "@/lib/queries";
import { AppShell } from "@/components/layout/AppSidebar";
import { AccessDenied } from "@/components/shared/access-denied";
import { MembersTable } from "@/components/members/MembersTable";
import { Skeleton } from "@/components/ui/skeleton";

function MembersSkeleton() {
  return (
    <div className="flex min-h-screen w-full">
      <div className="hidden w-[60px] shrink-0 border-r border-border bg-sidebar md:block" />
      <div className="flex-1 space-y-6 p-6">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}

async function loadMembersPageData(projectId: string) {
  try {
    const header = await getProjectHeaderData(projectId);
    const { members, workspaceUsers, memberWorkloads, canViewPresence } =
      await getProjectMembers(projectId);
    return {
      status: "ok" as const,
      header,
      members,
      workspaceUsers,
      memberWorkloads,
      canViewPresence,
    };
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

async function ProjectMembersLoader({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const result = await loadMembersPageData(projectId);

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
      <MembersTable
        project={result.header.project}
        initialMembers={result.members}
        workspaceUsers={result.workspaceUsers}
        memberWorkloads={result.memberWorkloads}
        canViewPresence={result.canViewPresence}
        currentUserId={result.header.session.user.id}
      />
    </AppShell>
  );
}

export default function ProjectMembersPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  return (
    <Suspense fallback={<MembersSkeleton />}>
      <ProjectMembersLoader params={params} />
    </Suspense>
  );
}
