"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { getFirstZodError, loginSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OAuthButtons } from "@/components/auth/OAuthButtons";

function sanitizeCallbackUrl(url: string | undefined): string {
  if (!url || !url.startsWith("/") || url.startsWith("//")) {
    return "/projects";
  }
  return url;
}

export function LoginForm({
  providers,
  smtpConfigured,
  callbackUrl,
}: {
  providers: { google: boolean; github: boolean };
  smtpConfigured: boolean;
  callbackUrl?: string;
}) {
  const router = useRouter();
  const safeCallback = sanitizeCallbackUrl(callbackUrl);

  const [mode, setMode] = React.useState<"login" | "forgot" | "reset">("login");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [otp, setOtp] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [needsVerification, setNeedsVerification] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, setIsPending] = React.useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsVerification(false);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(getFirstZodError(parsed.error));
      return;
    }

    setIsPending(true);
    try {
      const { error: authError } = await authClient.signIn.email({
        email: parsed.data.email,
        password: parsed.data.password,
        callbackURL: safeCallback,
      });

      if (authError) {
        const isUnverified =
          authError.status === 403 ||
          authError.code === "EMAIL_NOT_VERIFIED" ||
          (authError.message?.toLowerCase().includes("verif") ?? false);

        if (isUnverified) {
          setNeedsVerification(true);
          setError(
            "Your email address is not verified yet. Enter the 6-digit verification key sent to your inbox."
          );
          toast.info("Email verification required before signing in.");
          setIsPending(false);
          return;
        }

        const message = authError.message ?? "Invalid email or password.";
        setError(message);
        toast.error(message);
        setIsPending(false);
        return;
      }

      toast.success("Welcome back!");
      router.push(safeCallback);
      router.refresh();
    } catch {
      setError("Something went wrong while signing in.");
      setIsPending(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError("Enter your account email first.");
      return;
    }

    setIsPending(true);
    const { error: resetError } =
      await authClient.emailOtp.requestPasswordReset({
        email: email.trim(),
      });
    setIsPending(false);

    if (resetError) {
      setError(resetError.message ?? "Could not send password reset key.");
      return;
    }

    toast.success(
      smtpConfigured
        ? "Password reset key sent to your inbox."
        : "Password reset key logged to the server console."
    );
    setMode("reset");
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (otp.trim().length !== 6) {
      setError("Enter the 6-digit reset key.");
      return;
    }
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    setIsPending(true);
    const { error: resetError } = await authClient.emailOtp.resetPassword({
      email: email.trim(),
      otp: otp.trim(),
      password: newPassword,
    });
    setIsPending(false);

    if (resetError) {
      setError(resetError.message ?? "Invalid or expired reset key.");
      return;
    }

    toast.success("Password updated! You can now sign in.");
    setPassword("");
    setOtp("");
    setNewPassword("");
    setMode("login");
  };

  if (mode === "forgot") {
    return (
      <form onSubmit={handleRequestReset} className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold">Reset password</h2>
          <p className="text-xs text-muted-foreground">
            We&apos;ll send a 6-digit recovery key to your email.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reset-email">Email Address</Label>
          <Input
            id="reset-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            required
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {error}
          </div>
        )}

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending && <Loader2 className="size-4 animate-spin" />}
          Send recovery key
        </Button>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setMode("login");
          }}
          className="block w-full text-center text-xs text-muted-foreground hover:text-foreground hover:underline"
        >
          Back to sign in
        </button>
      </form>
    );
  }

  if (mode === "reset") {
    return (
      <form onSubmit={handleResetPassword} className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold">Enter recovery key</h2>
          <p className="text-xs text-muted-foreground">
            Enter the 6-digit key sent to <span className="font-medium text-foreground">{email}</span> and choose a new password.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reset-otp">6-Digit Key</Label>
          <Input
            id="reset-otp"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            placeholder="123456"
            className="font-mono tracking-[0.35em]"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reset-new-password">New Password</Label>
          <Input
            id="reset-new-password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 8 characters"
            required
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {error}
          </div>
        )}

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending && <Loader2 className="size-4 animate-spin" />}
          Update password
        </Button>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setMode("login");
          }}
          className="block w-full text-center text-xs text-muted-foreground hover:text-foreground hover:underline"
        >
          Back to sign in
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-5">
      <OAuthButtons providers={providers} callbackURL={safeCallback} />

      <div className="relative flex items-center">
        <div className="w-full border-t border-border" />
        <span className="shrink-0 px-3 text-[11px] uppercase tracking-wider text-muted-foreground">
          or continue with email
        </span>
        <div className="w-full border-t border-border" />
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Password</Label>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode("forgot");
              }}
              className="text-xs text-muted-foreground hover:text-foreground hover:underline"
            >
              Forgot password?
            </button>
          </div>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {error && (
          <div
            role="alert"
            className="space-y-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
          >
            <p>{error}</p>
            {needsVerification && email.trim() && (
              <Link
                href={`/verify-email?email=${encodeURIComponent(
                  email.trim()
                )}&callbackUrl=${encodeURIComponent(safeCallback)}`}
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-4"
              >
                <KeyRound className="size-3.5" />
                Enter verification key
                <ArrowRight className="size-3" />
              </Link>
            )}
          </div>
        )}

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending && <Loader2 className="size-4 animate-spin" />}
          Sign in
        </Button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          New to JiraFlow?{" "}
          <Link
            href="/signup"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Create account
          </Link>
        </span>
        <Link
          href="/verify-email"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Verify email key
        </Link>
      </div>
    </div>
  );
}
