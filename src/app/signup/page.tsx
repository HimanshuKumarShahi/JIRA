import { Suspense } from "react";
import { redirect } from "next/navigation";
import { authProviders } from "@/lib/auth";
import { isSmtpConfigured } from "@/lib/mailer";
import { getOptionalSession } from "@/lib/permissions";
import { AuthLayoutShell } from "@/components/auth/AuthLayoutShell";
import { SignupForm } from "@/components/auth/SignupForm";
import { Skeleton } from "@/components/ui/skeleton";

async function SignupContent() {
  const session = await getOptionalSession();
  if (session) {
    redirect("/projects");
  }
  return (
    <SignupForm
      providers={authProviders}
      smtpConfigured={isSmtpConfigured()}
    />
  );
}

export default function SignupPage() {
  return (
    <AuthLayoutShell
      title="Create your workspace account"
      subtitle="Verify your email with a 6-digit key or sign in with GitHub or Google."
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
            <Skeleton className="h-9 w-full" />
          </div>
        }
      >
        <SignupContent />
      </Suspense>
    </AuthLayoutShell>
  );
}
