"use client";

import * as React from "react";
import { Loader2, Search, UserPlus } from "lucide-react";
import { toast } from "sonner";
import type { ProjectRole } from "@/generated/prisma/enums";
import { inviteMember } from "@/actions/member-actions";
import {
  DESIGNATION_MAP,
  PROJECT_ROLE_OPTIONS,
  getInitials,
} from "@/lib/constants";
import type { MemberItem, WorkspaceUserOption } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getFirstZodError, inviteMemberSchema } from "@/lib/validators";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function InviteMemberModal({
  projectId,
  callerRole,
  workspaceUsers = [],
  existingMemberIds = [],
  onInvited,
}: {
  projectId: string;
  callerRole: ProjectRole;
  workspaceUsers?: WorkspaceUserOption[];
  existingMemberIds?: string[];
  onInvited: (member: MemberItem) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [directorySearch, setDirectorySearch] = React.useState("");
  const [role, setRole] = React.useState<ProjectRole>("DEVELOPER");
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, setIsPending] = React.useState(false);

  const memberSet = React.useMemo(
    () => new Set(existingMemberIds),
    [existingMemberIds]
  );

  const availableUsers = React.useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    return workspaceUsers
      .filter((u) => !memberSet.has(u.id))
      .filter(
        (u) =>
          !q ||
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
      );
  }, [workspaceUsers, memberSet, directorySearch]);

  const availableRoles = React.useMemo(
    () =>
      PROJECT_ROLE_OPTIONS.filter(
        (r) => callerRole === "ADMIN" || r.value !== "ADMIN"
      ),
    [callerRole]
  );

  const roleItems = React.useMemo(
    () => Object.fromEntries(availableRoles.map((r) => [r.value, r.label])),
    [availableRoles]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = inviteMemberSchema.safeParse({ projectId, email, role });
    if (!parsed.success) {
      setError(getFirstZodError(parsed.error));
      return;
    }

    setIsPending(true);
    const result = await inviteMember(parsed.data);
    setIsPending(false);

    if (!result.success) {
      setError(result.error);
      toast.error(result.error);
      return;
    }

    toast.success(`Added ${result.data.user.name} to the project`);
    onInvited(result.data);
    setEmail("");
    setDirectorySearch("");
    setRole("DEVELOPER");
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setError(null);
          setDirectorySearch("");
        }
      }}
    >
      <DialogTrigger render={<Button />}>
        <UserPlus className="size-4" />
        Invite Member
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add project member</DialogTitle>
          <DialogDescription>
            Pick a registered user from the workspace directory or enter their email address.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {workspaceUsers.length > 0 && (
            <div className="space-y-2">
              <Label>Registered Workspace Users</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search available users..."
                  value={directorySearch}
                  onChange={(e) => setDirectorySearch(e.target.value)}
                  className="h-8 pl-8 text-xs"
                />
              </div>

              <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-border bg-muted/25 p-1.5">
                {availableUsers.length === 0 ? (
                  <p className="py-3 text-center text-xs text-muted-foreground">
                    {workspaceUsers.every((u) => memberSet.has(u.id))
                      ? "All registered users are already in this project."
                      : "No matching users found."}
                  </p>
                ) : (
                  availableUsers.map((u) => {
                    const selected =
                      email.toLowerCase() === u.email.toLowerCase();
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setEmail(u.email)}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                          selected
                            ? "bg-primary/15 text-primary ring-1 ring-primary/30"
                            : "hover:bg-muted"
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Avatar size="sm" className="size-6 shrink-0">
                            {u.image && (
                              <AvatarImage src={u.image} alt={u.name} />
                            )}
                            <AvatarFallback className="text-[9px]">
                              {getInitials(u.name, u.email)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-foreground">
                              {u.name}
                            </span>
                            <span className="block truncate text-[10px] text-muted-foreground">
                              {u.email}
                            </span>
                          </span>
                        </span>
                        <span className="shrink-0 rounded bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground">
                          {DESIGNATION_MAP[u.designation]}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="invite-email">Email Address</Label>
            <Input
              id="invite-email"
              type="email"
              placeholder="teammate@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Project Role</Label>
            <Select
              value={role}
              onValueChange={(v) => v && setRole(v as ProjectRole)}
              items={roleItems}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableRoles.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    <span>{r.label}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {availableRoles.find((r) => r.value === role)?.description}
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

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="size-4 animate-spin" />}
              Add Member
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
