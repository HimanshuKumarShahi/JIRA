import { Suspense } from "react";
import { authProviders } from "@/lib/auth";
import { getProfilePageData } from "@/lib/queries";
import { AppShell } from "@/components/layout/AppSidebar";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { Skeleton } from "@/components/ui/skeleton";

function ProfileSkeleton() {
  return (
    <div className="flex min-h-screen w-full">
      <div className="hidden w-[248px] shrink-0 border-r border-border bg-sidebar md:block" />
      <div className="mx-auto w-full max-w-3xl flex-1 space-y-6 p-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    </div>
  );
}

async function ProfileLoader() {
  const { session, providers, stats, navProjects, isLead } =
    await getProfilePageData();

  return (
    <AppShell user={session.user} projects={navProjects} isLead={isLead}>
      <ProfileForm
        user={session.user}
        providers={providers}
        availableOAuth={authProviders}
        stats={stats}
      />
    </AppShell>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileLoader />
    </Suspense>
  );
}
