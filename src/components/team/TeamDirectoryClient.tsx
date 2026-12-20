"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FolderPlus,
  Loader2,
  Search,
  Shield,
  TicketPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type { ProjectRole, SystemRole } from "@/generated/prisma/enums";
import {
  quickAddMember,
  updateUserSystemRole,
} from "@/actions/member-actions";
import {
  DESIGNATION_MAP,
  PROJECT_ROLE_OPTIONS,
  getInitials,
} from "@/lib/constants";
import { isUserOnline } from "@/lib/presence";
import type { TeamDirectoryData, TeamDirectoryUser, UserWorkloadItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useNowMs } from "@/hooks/use-now-ms";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DesignationBadge,
  RoleBadge,
} from "@/components/shared/issue-badges";
import {
  PresenceStatusPill,
  WorkingHoursPill,
} from "@/components/shared/presence-badge";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UsersWorkloadChart } from "@/components/dashboard/WorkloadCharts";
import { AllotWorkModal } from "@/components/dashboard/AllotWorkModal";

export function TeamDirectoryClient({
  directory,
  currentUserId,
}: {
  directory: TeamDirectoryData;
  currentUserId: string;
}) {
  const router = useRouter();
  const [users, setUsers] = React.useState<TeamDirectoryUser[]>(directory.users);
  const [prevDirectoryUsers, setPrevDirectoryUsers] = React.useState(
    directory.users
  );
  if (prevDirectoryUsers !== directory.users) {
    setPrevDirectoryUsers(directory.users);
    setUsers(directory.users);
  }

  const [query, setQuery] = React.useState("");
  const [presenceFilter, setPresenceFilter] = React.useState<
    "ALL" | "ONLINE" | "OFFLINE"
  >("ALL");
  const nowMs = useNowMs();
  const [allotOpen, setAllotOpen] = React.useState(false);
  const [allotKey, setAllotKey] = React.useState(0);
  const [allotUserId, setAllotUserId] = React.useState<string | undefined>(
    undefined
  );

  const [assignTarget, setAssignTarget] =
    React.useState<TeamDirectoryUser | null>(null);
  const [assignProjectId, setAssignProjectId] = React.useState(
    directory.manageableProjects[0]?.id ?? ""
  );
  const [assignRole, setAssignRole] = React.useState<ProjectRole>("DEVELOPER");
  const [assigning, setAssigning] = React.useState(false);
  const [updatingSysId, setUpdatingSysId] = React.useState<string | null>(null);

  const onlineCount = React.useMemo(
    () =>
      users.filter((u) =>
        isUserOnline(u.presence.isOnline, u.presence.lastSeenAt, nowMs)
      ).length,
    [users, nowMs]
  );

  const filteredUsers = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const online = isUserOnline(
        u.presence.isOnline,
        u.presence.lastSeenAt,
        nowMs
      );
      if (presenceFilter === "ONLINE" && !online) return false;
      if (presenceFilter === "OFFLINE" && online) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        DESIGNATION_MAP[u.designation].toLowerCase().includes(q)
      );
    });
  }, [users, query, presenceFilter, nowMs]);

  const workloadItems: UserWorkloadItem[] = React.useMemo(
    () =>
      users
        .map((u) => ({
          user: {
            id: u.id,
            name: u.name,
            email: u.email,
            image: u.image,
            designation: u.designation,
            systemRole: u.systemRole,
          },
          presence: u.presence,
          counts: u.workload,
          overdueCount: 0,
          projectCount: u.memberships.length,
          activeTickets: u.activeTickets,
        }))
        .sort((a, b) => b.counts.active - a.counts.active),
    [users]
  );

  const openAllotForUser = (userId?: string) => {
    setAllotUserId(userId);
    setAllotKey((k) => k + 1);
    setAllotOpen(true);
  };

  const openAssignProject = (user: TeamDirectoryUser) => {
    const memberIds = new Set(user.memberships.map((m) => m.projectId));
    const firstMissing = directory.manageableProjects.find(
      (p) => !memberIds.has(p.id)
    );
    setAssignProjectId(
      firstMissing?.id ?? directory.manageableProjects[0]?.id ?? ""
    );
    setAssignRole("DEVELOPER");
    setAssignTarget(user);
  };

  const handleAssignToProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget || !assignProjectId) return;

    setAssigning(true);
    const res = await quickAddMember({
      projectId: assignProjectId,
      userId: assignTarget.id,
      role: assignRole,
    });
    setAssigning(false);

    if (!res.success) {
      toast.error(res.error);
      return;
    }

    const proj = directory.manageableProjects.find(
      (p) => p.id === assignProjectId
    );
    if (proj) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === assignTarget.id
            ? {
                ...u,
                memberships: [
                  ...u.memberships,
                  {
                    projectId: proj.id,
                    projectKey: proj.key,
                    projectName: proj.name,
                    role: assignRole,
                  },
                ],
              }
            : u
        )
      );
    }

    toast.success(`Added ${assignTarget.name} to ${proj?.name ?? "project"}`);
    setAssignTarget(null);
    router.refresh();
  };

  const handleSystemRoleChange = async (
    userId: string,
    systemRole: SystemRole
  ) => {
    const prevUsers = users;
    setUpdatingSysId(userId);
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, systemRole } : u))
    );

    const res = await updateUserSystemRole({ userId, systemRole });
    setUpdatingSysId(null);

    if (!res.success) {
      setUsers(prevUsers);
      toast.error(res.error);
      return;
    }

    toast.success("Platform role updated");
    router.refresh();
  };

  const projectItems = React.useMemo(
    () =>
      Object.fromEntries(
        directory.manageableProjects.map((p) => [p.id, `${p.key} — ${p.name}`])
      ),
    [directory.manageableProjects]
  );

  const selectedProjectRole = directory.manageableProjects.find(
    (p) => p.id === assignProjectId
  )?.role;

  const availableRoles = React.useMemo(
    () =>
      PROJECT_ROLE_OPTIONS.filter(
        (r) =>
          directory.isSuperAdmin ||
          selectedProjectRole === "ADMIN" ||
          r.value !== "ADMIN"
      ),
    [directory.isSuperAdmin, selectedProjectRole]
  );

  const roleItems = React.useMemo(
    () => Object.fromEntries(availableRoles.map((r) => [r.value, r.label])),
    [availableRoles]
  );

  const sysRoleItems = {
    USER: "Standard User",
    SUPER_ADMIN: "Super Admin",
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-8 px-4 py-7 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            <Users className="size-3" />
            {directory.isSuperAdmin
              ? "Platform Directory (Super Admin)"
              : "Team & Assignment Directory"}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Workspace Users &amp; Job Allotment
          </h1>
          <p className="text-sm text-muted-foreground">
            View every registered user, check their live working jobs graph, add them to projects, or allot tickets directly.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeToggle className="hidden sm:inline-flex" />
          {directory.manageableProjects.length > 0 && (
            <Button onClick={() => openAllotForUser(undefined)}>
              <TicketPlus className="size-4" />
              Allot Ticket
            </Button>
          )}
        </div>
      </div>

      {/* Team Working Jobs Graph */}
      <UsersWorkloadChart
        workloads={workloadItems}
        onAllotUser={(uid) => openAllotForUser(uid)}
      />

      {/* Directory Table */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full max-w-sm sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search users by name, email, or designation..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-8"
                aria-label="Search workspace users"
              />
            </div>

            <div className="inline-flex rounded-lg border border-border bg-muted/60 p-0.5 text-xs">
              {(
                [
                  { id: "ALL", label: `All (${users.length})` },
                  { id: "ONLINE", label: `Online (${onlineCount})` },
                  {
                    id: "OFFLINE",
                    label: `Offline (${users.length - onlineCount})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPresenceFilter(tab.id)}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-medium transition-colors",
                    presenceFilter === tab.id
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <span className="text-xs text-muted-foreground">
            {filteredUsers.length} of {users.length} registered users
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Status &amp; Last Seen</TableHead>
                <TableHead>Working Hours</TableHead>
                <TableHead>Designation</TableHead>
                {directory.isSuperAdmin && (
                  <TableHead className="w-[170px]">System Role</TableHead>
                )}
                <TableHead>Project Memberships</TableHead>
                <TableHead className="w-[160px]">Working Jobs</TableHead>
                <TableHead className="w-[220px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={directory.isSuperAdmin ? 8 : 7}
                    className="h-28 text-center text-sm text-muted-foreground"
                  >
                    No users match your search.
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar size="default">
                          {u.image && <AvatarImage src={u.image} alt={u.name} />}
                          <AvatarFallback>
                            {getInitials(u.name, u.email)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-medium">
                            <span className="truncate">{u.name}</span>
                            {u.systemRole === "SUPER_ADMIN" && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                                <Shield className="size-2.5" />
                                Super Admin
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {u.email}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <PresenceStatusPill presence={u.presence} />
                    </TableCell>

                    <TableCell>
                      <WorkingHoursPill presence={u.presence} />
                    </TableCell>

                    <TableCell>
                      <DesignationBadge designation={u.designation} />
                    </TableCell>

                    {directory.isSuperAdmin && (
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Select
                            value={u.systemRole}
                            onValueChange={(v) => {
                              if (v)
                                handleSystemRoleChange(u.id, v as SystemRole);
                            }}
                            disabled={
                              u.id === currentUserId || updatingSysId === u.id
                            }
                            items={sysRoleItems}
                          >
                            <SelectTrigger size="sm" className="w-[145px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="USER">Standard User</SelectItem>
                              <SelectItem value="SUPER_ADMIN">
                                Super Admin
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          {updatingSysId === u.id && (
                            <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                          )}
                        </div>
                      </TableCell>
                    )}

                    <TableCell>
                      {u.memberships.length === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          Not assigned to your projects yet
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {u.memberships.map((m) => (
                            <Link
                              key={m.projectId}
                              href={`/projects/${m.projectId}`}
                              className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-1.5 py-0.5 text-[11px] hover:border-primary/50"
                            >
                              <span className="font-mono font-semibold text-primary">
                                {m.projectKey}
                              </span>
                              <RoleBadge role={m.role} className="border-0 bg-transparent px-0" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </TableCell>

                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium tabular-nums">
                            {u.workload.active} open
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {u.workload.DONE} done
                          </span>
                        </div>
                        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          {u.workload.total > 0 && (
                            <>
                              <div
                                className="bg-blue-500"
                                style={{
                                  width: `${
                                    (u.workload.IN_PROGRESS /
                                      u.workload.total) *
                                    100
                                  }%`,
                                }}
                              />
                              <div
                                className="bg-amber-500"
                                style={{
                                  width: `${
                                    (u.workload.IN_REVIEW / u.workload.total) *
                                    100
                                  }%`,
                                }}
                              />
                              <div
                                className="bg-slate-400"
                                style={{
                                  width: `${
                                    (u.workload.TODO / u.workload.total) * 100
                                  }%`,
                                }}
                              />
                              <div
                                className="bg-emerald-500"
                                style={{
                                  width: `${
                                    (u.workload.DONE / u.workload.total) * 100
                                  }%`,
                                }}
                              />
                            </>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {directory.manageableProjects.length > 0 && (
                          <>
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => openAssignProject(u)}
                            >
                              <FolderPlus className="size-3.5" />
                              Add to Project
                            </Button>
                            <Button
                              size="xs"
                              onClick={() => openAllotForUser(u.id)}
                            >
                              <TicketPlus className="size-3.5" />
                              Allot
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Add User to Project Dialog */}
      <Dialog
        open={assignTarget !== null}
        onOpenChange={(open) => !open && setAssignTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add {assignTarget?.name} to Project</DialogTitle>
            <DialogDescription>
              Select one of your managed projects and assign their project role.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAssignToProject} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Project</Label>
              <Select
                value={assignProjectId}
                onValueChange={(v) => v && setAssignProjectId(v)}
                items={projectItems}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {directory.manageableProjects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.key} — {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select
                value={assignRole}
                onValueChange={(v) => v && setAssignRole(v as ProjectRole)}
                items={roleItems}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableRoles.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAssignTarget(null)}
                disabled={assigning}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={assigning}>
                {assigning && <Loader2 className="size-4 animate-spin" />}
                Add Member
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AllotWorkModal
        key={`${allotKey}-${allotUserId ?? "none"}`}
        open={allotOpen}
        onOpenChange={setAllotOpen}
        projects={directory.manageableProjects}
        users={users}
        defaultAssigneeId={allotUserId}
      />
    </div>
  );
}
