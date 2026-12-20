"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Crown, Loader2, LogOut, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { ProjectRole } from "@/generated/prisma/enums";
import {
  leaveProject,
  removeMember,
  updateMemberRole,
} from "@/actions/member-actions";
import { PROJECT_ROLE_OPTIONS, getInitials } from "@/lib/constants";
import type {
  MemberItem,
  MemberWorkloadStats,
  ProjectDetail,
  WorkspaceUserOption,
} from "@/lib/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ProjectHeader } from "@/components/layout/ProjectHeader";
import { InviteMemberModal } from "@/components/members/InviteMemberModal";
import {
  DesignationBadge,
  RoleBadge,
} from "@/components/shared/issue-badges";
import {
  PresenceStatusPill,
  WorkingHoursPill,
} from "@/components/shared/presence-badge";

export function MembersTable({
  project,
  initialMembers,
  workspaceUsers = [],
  memberWorkloads = {},
  canViewPresence = false,
  currentUserId,
}: {
  project: ProjectDetail;
  initialMembers: MemberItem[];
  workspaceUsers?: WorkspaceUserOption[];
  memberWorkloads?: Record<string, MemberWorkloadStats>;
  canViewPresence?: boolean;
  currentUserId: string;
}) {
  const router = useRouter();
  const [members, setMembers] = React.useState<MemberItem[]>(initialMembers);
  const [prevInitial, setPrevInitial] = React.useState(initialMembers);
  if (prevInitial !== initialMembers) {
    setPrevInitial(initialMembers);
    setMembers(initialMembers);
  }
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = React.useState<MemberItem | null>(
    null
  );
  const [removing, setRemoving] = React.useState(false);
  const [leaveOpen, setLeaveOpen] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);

  const canInvite =
    project.currentRole === "ADMIN" ||
    project.currentRole === "PROJECT_MANAGER";
  const isAdmin = project.currentRole === "ADMIN";
  const isProjectOwner = project.ownerId === currentUserId;
  const isMember = members.some((m) => m.userId === currentUserId);

  const roleItems = React.useMemo(
    () =>
      Object.fromEntries(PROJECT_ROLE_OPTIONS.map((r) => [r.value, r.label])),
    []
  );

  const handleRoleChange = async (memberId: string, role: ProjectRole) => {
    const prevMembers = members;
    setUpdatingId(memberId);
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, role } : m))
    );

    const res = await updateMemberRole({
      projectId: project.id,
      memberId,
      role,
    });
    setUpdatingId(null);

    if (!res.success) {
      setMembers(prevMembers);
      toast.error(res.error);
      return;
    }

    toast.success("Member role updated");
  };

  const handleRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    const res = await removeMember({
      projectId: project.id,
      memberId: removeTarget.id,
    });
    setRemoving(false);

    if (!res.success) {
      toast.error(res.error);
      return;
    }

    setMembers((prev) => prev.filter((m) => m.id !== removeTarget.id));
    toast.success(`Removed ${removeTarget.user.name}`);
    setRemoveTarget(null);
  };

  const handleLeave = async () => {
    setLeaving(true);
    const res = await leaveProject(project.id);
    setLeaving(false);

    if (!res.success) {
      toast.error(res.error);
      return;
    }

    toast.success(`Left ${project.name}`);
    setLeaveOpen(false);
    router.push("/projects");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col">
      <ProjectHeader
        project={project}
        actions={
          <div className="flex items-center gap-2">
            {isMember && !isProjectOwner && (
              <Button
                variant="outline"
                size="sm"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setLeaveOpen(true)}
              >
                <LogOut className="size-3.5" />
                Leave Project
              </Button>
            )}
            {canInvite && (
              <InviteMemberModal
                projectId={project.id}
                callerRole={project.currentRole}
                workspaceUsers={workspaceUsers}
                existingMemberIds={members.map((m) => m.userId)}
                onInvited={(member) => setMembers((prev) => [...prev, member])}
              />
            )}
          </div>
        }
      />

      <div className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {members.length} {members.length === 1 ? "member" : "members"} in{" "}
            <span className="font-medium text-foreground">{project.name}</span>
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead className="w-[200px]">Project Role</TableHead>
                {canViewPresence && (
                  <TableHead className="w-[200px]">Status &amp; Hours</TableHead>
                )}
                <TableHead className="w-[180px]">Working Jobs</TableHead>
                <TableHead className="w-[140px]">Joined</TableHead>
                {canInvite && (
                  <TableHead className="w-[120px] text-right">
                    Actions
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => {
                const isOwner = member.userId === project.ownerId;
                const isSelf = member.userId === currentUserId;
                const canRemove =
                  canInvite &&
                  !isOwner &&
                  (isAdmin || member.role !== "ADMIN");
                const stats = memberWorkloads[member.userId] ?? {
                  TODO: 0,
                  IN_PROGRESS: 0,
                  IN_REVIEW: 0,
                  DONE: 0,
                  total: 0,
                };
                const openJobs =
                  stats.TODO + stats.IN_PROGRESS + stats.IN_REVIEW;

                return (
                  <TableRow key={member.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar size="default">
                          {member.user.image && (
                            <AvatarImage
                              src={member.user.image}
                              alt={member.user.name}
                            />
                          )}
                          <AvatarFallback>
                            {getInitials(member.user.name, member.user.email)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-medium">
                            <span className="truncate">{member.user.name}</span>
                            {isOwner && (
                              <span
                                title="Project Owner"
                                className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400"
                              >
                                <Crown className="size-3" />
                                Owner
                              </span>
                            )}
                            {isSelf && (
                              <span className="text-[11px] font-normal text-muted-foreground">
                                (you)
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {member.user.email}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <DesignationBadge designation={member.user.designation} />
                    </TableCell>
                    <TableCell>
                      {isAdmin && !isOwner ? (
                        <div className="flex items-center gap-2">
                          <Select
                            value={member.role}
                            onValueChange={(v) => {
                              if (v)
                                handleRoleChange(member.id, v as ProjectRole);
                            }}
                            disabled={updatingId === member.id}
                            items={roleItems}
                          >
                            <SelectTrigger size="sm" className="w-[165px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {PROJECT_ROLE_OPTIONS.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {updatingId === member.id && (
                            <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                          )}
                        </div>
                      ) : (
                        <RoleBadge role={member.role} />
                      )}
                    </TableCell>
                    {canViewPresence && (
                      <TableCell>
                        {member.presence ? (
                          <div className="space-y-1">
                            <PresenceStatusPill presence={member.presence} />
                            <WorkingHoursPill presence={member.presence} />
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    )}
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium tabular-nums">
                            {openJobs} active
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {stats.DONE} done
                          </span>
                        </div>
                        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          {stats.total > 0 && (
                            <>
                              <div
                                className="bg-blue-500"
                                style={{
                                  width: `${
                                    (stats.IN_PROGRESS / stats.total) * 100
                                  }%`,
                                }}
                              />
                              <div
                                className="bg-amber-500"
                                style={{
                                  width: `${
                                    (stats.IN_REVIEW / stats.total) * 100
                                  }%`,
                                }}
                              />
                              <div
                                className="bg-slate-400"
                                style={{
                                  width: `${(stats.TODO / stats.total) * 100}%`,
                                }}
                              />
                              <div
                                className="bg-emerald-500"
                                style={{
                                  width: `${(stats.DONE / stats.total) * 100}%`,
                                }}
                              />
                            </>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {format(new Date(member.joinedAt), "MMM d, yyyy")}
                    </TableCell>
                    {canInvite && (
                      <TableCell className="text-right">
                        {canRemove ? (
                          <Button
                            variant="ghost"
                            size="xs"
                            className="text-destructive/85 hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setRemoveTarget(member)}
                          >
                            <Trash2 className="size-3.5" />
                            Remove
                          </Button>
                        ) : null}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      <AlertDialog
        open={removeTarget !== null}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remove {removeTarget?.user.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              They will lose access to this project and any issues assigned to them will be marked unassigned.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleRemove}
              disabled={removing}
            >
              {removing && <Loader2 className="size-4 animate-spin" />}
              Remove Member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={leaveOpen} onOpenChange={setLeaveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave {project.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              You will lose access to this project until an Admin or Project Manager invites you back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={leaving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleLeave}
              disabled={leaving}
            >
              {leaving && <Loader2 className="size-4 animate-spin" />}
              Leave Project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
