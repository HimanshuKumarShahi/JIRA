import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isSmtpConfigured } from "@/lib/mailer";
import { getOptionalSession } from "@/lib/permissions";
import { AuthLayoutShell } from "@/components/auth/AuthLayoutShell";
import { VerifyEmailForm } from "@/components/auth/VerifyEmailForm";
import { Skeleton } from "@/components/ui/skeleton";

async function VerifyEmailContent({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; callbackUrl?: string }>;
}) {
  const session = await getOptionalSession();
  if (session) {
    redirect("/projects");
  }
  const params = await searchParams;
  return (
    <VerifyEmailForm
      defaultEmail={params.email ?? ""}
      callbackUrl={params.callbackUrl ?? "/projects"}
      smtpConfigured={isSmtpConfigured()}
    />
  );
}

export default function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; callbackUrl?: string }>;
}) {
  return (
    <AuthLayoutShell
      title="Verify your email address"
      subtitle="Enter the 6-digit verification key to activate your account and enter the workspace."
    >
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        }
      >
        <VerifyEmailContent searchParams={searchParams} />
      </Suspense>
    </AuthLayoutShell>
  );
}
