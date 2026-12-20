"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Designation } from "@/generated/prisma/enums";
import { authClient } from "@/lib/auth-client";
import { DESIGNATION_OPTIONS, DESIGNATION_MAP } from "@/lib/constants";
import { getFirstZodError, signupSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { OAuthButtons } from "@/components/auth/OAuthButtons";

export function SignupForm({
  providers,
  smtpConfigured,
}: {
  providers: { google: boolean; github: boolean };
  smtpConfigured: boolean;
}) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [designation, setDesignation] =
    React.useState<Designation>("SOFTWARE_DEVELOPER");
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, setIsPending] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = signupSchema.safeParse({
      name,
      email,
      password,
      designation,
    });

    if (!parsed.success) {
      setError(getFirstZodError(parsed.error));
      return;
    }

    setIsPending(true);
    try {
      const { error: authError } = await authClient.signUp.email({
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        designation: parsed.data.designation,
        callbackURL: "/projects",
      });

      if (authError) {
        const message = authError.message ?? "Could not create your account.";
        setError(message);
        toast.error(message);
        setIsPending(false);
        return;
      }

      toast.success(
        smtpConfigured
          ? "Verification key sent! Check your inbox to activate your account."
          : "Account created! Check the server console for your 6-digit verification key."
      );
      router.push(
        `/verify-email?email=${encodeURIComponent(parsed.data.email)}`
      );
      router.refresh();
    } catch {
      setError("Something went wrong while creating your account.");
      setIsPending(false);
    }
  };

  return (
    <div className="space-y-5">
      <OAuthButtons providers={providers} callbackURL="/projects" />

      <div className="relative flex items-center">
        <div className="w-full border-t border-border" />
        <span className="shrink-0 px-3 text-[11px] uppercase tracking-wider text-muted-foreground">
          or register with email
        </span>
        <div className="w-full border-t border-border" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="signup-name">Full Name</Label>
          <Input
            id="signup-name"
            type="text"
            autoComplete="name"
            placeholder="Alex Rivera"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="signup-email">Work Email</Label>
          <Input
            id="signup-email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="signup-password">Password</Label>
          <Input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="signup-designation">Designation</Label>
          <Select
            value={designation}
            onValueChange={(val) => {
              if (val) setDesignation(val as Designation);
            }}
            items={DESIGNATION_MAP}
          >
            <SelectTrigger id="signup-designation" className="w-full">
              <SelectValue placeholder="Select your role" />
            </SelectTrigger>
            <SelectContent>
              {DESIGNATION_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Shown as your profile badge. A 6-digit verification key will be sent before first sign-in.
          </p>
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
          Create account &amp; send key
        </Button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          Already registered?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </span>
        <Link
          href="/verify-email"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Have a key? Verify email
        </Link>
      </div>
    </div>
  );
}
