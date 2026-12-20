"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, MailCheck, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { getFirstZodError, verifyEmailOtpSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function VerifyEmailForm({
  defaultEmail = "",
  smtpConfigured,
  callbackUrl = "/projects",
}: {
  defaultEmail?: string;
  smtpConfigured: boolean;
  callbackUrl?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = React.useState(defaultEmail);
  const [otp, setOtp] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [verifying, setVerifying] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(0);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = verifyEmailOtpSchema.safeParse({ email, otp });
    if (!parsed.success) {
      setError(getFirstZodError(parsed.error));
      return;
    }

    setVerifying(true);
    try {
      const { error: verifyError } = await authClient.emailOtp.verifyEmail({
        email: parsed.data.email,
        otp: parsed.data.otp,
      });

      if (verifyError) {
        const msg =
          verifyError.message ??
          "Invalid or expired verification key. Try requesting a new one.";
        setError(msg);
        toast.error(msg);
        setVerifying(false);
        return;
      }

      toast.success("Email verified! Welcome to JiraFlow.");
      const safeTarget =
        callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
          ? callbackUrl
          : "/projects";
      router.push(safeTarget);
      router.refresh();
    } catch {
      setError("Could not verify your email key. Please try again.");
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Enter your email address first.");
      return;
    }

    setError(null);
    setResending(true);
    try {
      const { error: sendError } =
        await authClient.emailOtp.sendVerificationOtp({
          email: trimmedEmail,
          type: "email-verification",
        });
      setResending(false);

      if (sendError) {
        const msg = sendError.message ?? "Unable to resend verification key.";
        setError(msg);
        toast.error(msg);
        return;
      }

      setCooldown(30);
      toast.success(
        smtpConfigured
          ? `Sent a new 6-digit key to ${trimmedEmail}`
          : "Generated a new 6-digit key (check your server console)."
      );
    } catch {
      setResending(false);
      toast.error("Failed to resend verification key.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-border bg-muted/40 p-3.5 text-xs text-muted-foreground">
        <div className="flex items-start gap-2.5">
          <MailCheck className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="space-y-1">
            <p className="font-medium text-foreground">
              {smtpConfigured
                ? "Verification key sent via SMTP (Mailtrap)"
                : "Local server console delivery"}
            </p>
            <p>
              {smtpConfigured
                ? "Check your Mailtrap inbox (or email client) for the 6-digit verification key. Keys expire in 10 minutes."
                : "SMTP credentials are not set in .env yet — check your running Next.js server terminal for the 6-digit verification key, or add Mailtrap credentials to .env."}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleVerify} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="verify-email">Email Address</Label>
          <Input
            id="verify-email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="verify-otp">6-Digit Verification Key</Label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="verify-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              maxLength={6}
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              className="pl-9 font-mono text-base tracking-[0.35em]"
              required
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {error}
          </div>
        )}

        <Button type="submit" className="w-full" disabled={verifying}>
          {verifying && <Loader2 className="size-4 animate-spin" />}
          Verify &amp; Continue
        </Button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs">
        <button
          type="button"
          onClick={handleResend}
          disabled={resending || cooldown > 0}
          className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
        >
          {resending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <RefreshCw className="size-3.5" />
          )}
          {cooldown > 0
            ? `Resend key in ${cooldown}s`
            : "Resend verification key"}
        </button>

        <Link
          href="/login"
          className="text-muted-foreground hover:text-foreground hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
