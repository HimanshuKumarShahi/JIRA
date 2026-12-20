import { Suspense } from "react";
import { redirect } from "next/navigation";
import { authProviders } from "@/lib/auth";
import { isSmtpConfigured } from "@/lib/mailer";
import { getOptionalSession } from "@/lib/permissions";
import { AuthLayoutShell } from "@/components/auth/AuthLayoutShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { Skeleton } from "@/components/ui/skeleton";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const session = await getOptionalSession();
  if (session) {
    redirect("/projects");
  }
  const params = await searchParams;
  return (
    <LoginForm
      providers={authProviders}
      smtpConfigured={isSmtpConfigured()}
      callbackUrl={params.callbackUrl}
    />
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  return (
    <AuthLayoutShell
      title="Sign in to your workspace"
      subtitle="Use your verified email credentials or connect with GitHub or Google."
    >
      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        }
      >
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </AuthLayoutShell>
  );
}
