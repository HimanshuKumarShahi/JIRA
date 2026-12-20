"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  CheckCircle2,
  Clock,
  FolderKanban,
  KeyRound,
  Link2,
  Loader2,
  Save,
  Ticket,
} from "lucide-react";
import { toast } from "sonner";
import type { Designation } from "@/generated/prisma/enums";
import { authClient } from "@/lib/auth-client";
import { updateProfile } from "@/actions/profile-actions";
import {
  DESIGNATION_MAP,
  DESIGNATION_OPTIONS,
  getInitials,
} from "@/lib/constants";
import { formatWorkedDuration } from "@/lib/presence";
import type { UserSummary } from "@/lib/types";
import { getFirstZodError, updateProfileSchema } from "@/lib/validators";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DesignationBadge } from "@/components/shared/issue-badges";
import { ThemeToggle } from "@/components/shared/theme-toggle";

function formatProviderName(providerId: string): string {
  switch (providerId) {
    case "google":
      return "Google OAuth";
    case "github":
      return "GitHub OAuth";
    case "credential":
      return "Email & Password";
    default:
      return providerId;
  }
}

export function ProfileForm({
  user,
  providers,
  availableOAuth,
  stats,
}: {
  user: UserSummary;
  providers: { providerId: string; connectedAt: string }[];
  availableOAuth: { google: boolean; github: boolean };
  stats: { projectCount: number; assignedTaskCount: number };
}) {
  const router = useRouter();
  const [name, setName] = React.useState(user.name);
  const [image, setImage] = React.useState(user.image ?? "");
  const [designation, setDesignation] = React.useState<Designation>(
    user.designation
  );
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [linking, setLinking] = React.useState<"github" | "google" | null>(
    null
  );

  const connectedIds = new Set(providers.map((p) => p.providerId));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = updateProfileSchema.safeParse({ name, image, designation });
    if (!parsed.success) {
      setError(getFirstZodError(parsed.error));
      return;
    }

    setSaving(true);
    const res = await updateProfile(parsed.data);
    setSaving(false);

    if (!res.success) {
      setError(res.error);
      toast.error(res.error);
      return;
    }

    toast.success("Profile updated");
    router.refresh();
  };

  const handleLinkProvider = async (provider: "github" | "google") => {
    if (!availableOAuth[provider]) {
      toast.info(
        `Add ${provider.toUpperCase()}_CLIENT_ID and SECRET to .env to connect ${provider}.`
      );
      return;
    }
    setLinking(provider);
    try {
      const { error: linkError } = await authClient.linkSocial({
        provider,
        callbackURL: "/profile",
      });
      if (linkError) {
        toast.error(linkError.message ?? `Could not connect ${provider}.`);
        setLinking(null);
      }
    } catch {
      toast.error(`Failed to link ${provider}.`);
      setLinking(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Profile Settings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your display name, avatar, job designation, theme, and connected accounts.
          </p>
        </div>
        <ThemeToggle />
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FolderKanban className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-semibold">{stats.projectCount}</div>
              <div className="text-xs text-muted-foreground">
                Active Projects
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Ticket className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-semibold">
                {stats.assignedTaskCount}
              </div>
              <div className="text-xs text-muted-foreground">
                Assigned Issues
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="flex size-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Clock className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-semibold tabular-nums">
                {formatWorkedDuration(user.workedSecondsToday ?? 0)}
              </div>
              <div className="text-xs text-muted-foreground">
                Worked Today · {formatWorkedDuration(user.totalWorkedSeconds ?? 0)} total
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Profile Form */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar size="lg">
              {image && <AvatarImage src={image} alt={name || user.email} />}
              <AvatarFallback>{getInitials(name, user.email)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <CardTitle className="truncate">{name || user.name}</CardTitle>
              <CardDescription className="truncate">{user.email}</CardDescription>
              <div className="mt-1.5">
                <DesignationBadge designation={designation} />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="profile-name">Display Name</Label>
              <Input
                id="profile-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-avatar">Avatar URL</Label>
              <Input
                id="profile-avatar"
                type="url"
                placeholder="https://example.com/avatar.png"
                value={image}
                onChange={(e) => setImage(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Provide a public http(s) image URL, or leave blank to use initials.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-designation">Designation</Label>
              <Select
                value={designation}
                onValueChange={(v) => v && setDesignation(v as Designation)}
                items={DESIGNATION_MAP}
              >
                <SelectTrigger id="profile-designation" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DESIGNATION_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Informational job badge only — project permissions are controlled per workspace.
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

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                Save Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Connected Providers */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="size-4 text-muted-foreground" />
            Connected Sign-In Methods
          </CardTitle>
          <CardDescription>
            Authentication providers linked to your account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {providers.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No providers connected.
            </p>
          ) : (
            <div className="space-y-2.5">
              {providers.map((p) => (
                <div
                  key={`${p.providerId}-${p.connectedAt}`}
                  className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2.5"
                >
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <CheckCircle2 className="size-4 text-emerald-500" />
                    {formatProviderName(p.providerId)}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Connected {format(new Date(p.connectedAt), "MMM d, yyyy")}
                  </span>
                </div>
              ))}
            </div>
          )}

          {(!connectedIds.has("github") || !connectedIds.has("google")) && (
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
              {!connectedIds.has("github") && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={linking !== null}
                  onClick={() => handleLinkProvider("github")}
                >
                  {linking === "github" ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Link2 className="size-3.5" />
                  )}
                  Link GitHub
                </Button>
              )}
              {!connectedIds.has("google") && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={linking !== null}
                  onClick={() => handleLinkProvider("google")}
                >
                  {linking === "google" ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Link2 className="size-3.5" />
                  )}
                  Link Google
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
