"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  Layers,
  Shield,
  TicketPlus,
  Users,
} from "lucide-react";
import type { Status } from "@/generated/prisma/enums";
import { DESIGNATION_MAP } from "@/lib/constants";
import { formatWorkedDuration, isUserOnline } from "@/lib/presence";
import type { DashboardData } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useNowMs } from "@/hooks/use-now-ms";
import { Button } from "@/components/ui/button";
import { CreateProjectModal } from "@/components/projects/CreateProjectModal";
import { ProjectGrid } from "@/components/projects/ProjectGrid";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import {
  IssueTypeIcon,
  PriorityBadge,
  StatusBadge,
} from "@/components/shared/issue-badges";
import {
  PriorityBreakdownChart,
  StatusDonutChart,
  UsersWorkloadChart,
} from "@/components/dashboard/WorkloadCharts";
import { AllotWorkModal } from "@/components/dashboard/AllotWorkModal";
import { useTodayMs } from "@/hooks/use-today-ms";

export function DashboardClient({ data }: { data: DashboardData }) {
  const [viewMode, setViewMode] = React.useState<"lead" | "personal">(
    data.isLead ? "lead" : "personal"
  );
  const [allotOpen, setAllotOpen] = React.useState(false);
  const [allotKey, setAllotKey] = React.useState(0);
  const [allotUserId, setAllotUserId] = React.useState<string | undefined>(
    undefined
  );
  const [myFilter, setMyFilter] = React.useState<"ALL" | Status>("ALL");
  const todayMs = useTodayMs();
  const nowMs = useNowMs();

  const onlineUsersCount = React.useMemo(
    () =>
      data.workloads.filter((w) =>
        isUserOnline(w.presence.isOnline, w.presence.lastSeenAt, nowMs)
      ).length,
    [data.workloads, nowMs]
  );

  const manageableProjects = React.useMemo(
    () =>
      data.projects.filter(
        (p) =>
          data.isSuperAdmin ||
          p.role === "ADMIN" ||
          p.role === "PROJECT_MANAGER"
      ),
    [data.projects, data.isSuperAdmin]
  );

  const openAllotForUser = (userId?: string) => {
    setAllotUserId(userId);
    setAllotKey((k) => k + 1);
    setAllotOpen(true);
  };

  // Personal stats (used for normal users and "My Assigned Work" tab)
  const myStatusTotals = React.useMemo(() => {
    const counts = {
      TODO: 0,
      IN_PROGRESS: 0,
      IN_REVIEW: 0,
      DONE: 0,
      total: data.myTasks.length,
    };
    const priorities = { URGENT: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    for (const t of data.myTasks) {
      counts[t.status] += 1;
      priorities[t.priority] += 1;
    }
    return { counts, priorities };
  }, [data.myTasks]);

  const filteredMyTasks = React.useMemo(() => {
    if (myFilter === "ALL") return data.myTasks;
    return data.myTasks.filter((t) => t.status === myFilter);
  }, [data.myTasks, myFilter]);

  const totalWorkingJobs =
    data.statusTotals.TODO +
    data.statusTotals.IN_PROGRESS +
    data.statusTotals.IN_REVIEW;

  const totalOverdueJobs = React.useMemo(
    () => data.workloads.reduce((acc, w) => acc + w.overdueCount, 0),
    [data.workloads]
  );

  return (
    <div className="mx-auto max-w-[1440px] space-y-8 px-4 py-7 sm:px-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
              <Shield className="size-3" />
              {data.isSuperAdmin
                ? "Platform Super Admin"
                : data.isLead
                ? "Admin / Project Manager Workspace"
                : DESIGNATION_MAP[data.session.user.designation]}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {viewMode === "lead"
              ? "Operations & Team Workload"
              : `Welcome back, ${data.session.user.name}`}
          </h1>
          <p className="text-sm text-muted-foreground">
            {viewMode === "lead"
              ? "Monitor active jobs across your team, spot overdue work, and allot tickets to any workspace user."
              : "Track your assigned tickets across projects, check deadlines, and jump straight into active boards."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {data.isLead && (
            <div
              role="group"
              aria-label="Dashboard perspective"
              className="inline-flex rounded-lg border border-border bg-muted/60 p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => setViewMode("lead")}
                className={cn(
                  "rounded-md px-3 py-1.5 font-medium transition-colors",
                  viewMode === "lead"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Admin &amp; Workload
              </button>
              <button
                type="button"
                onClick={() => setViewMode("personal")}
                className={cn(
                  "rounded-md px-3 py-1.5 font-medium transition-colors",
                  viewMode === "personal"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                My Work ({data.myTasks.length})
              </button>
            </div>
          )}

          <ThemeToggle className="hidden sm:inline-flex" />

          {data.isLead && manageableProjects.length > 0 && (
            <Button
              variant="outline"
              onClick={() => openAllotForUser(undefined)}
            >
              <TicketPlus className="size-4" />
              Allot Ticket
            </Button>
          )}

          <CreateProjectModal />
        </div>
      </div>

      {viewMode === "lead" && data.isLead ? (
        <>
          {/* Lead Executive KPIs */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Managed Projects</span>
                <FolderKanban className="size-4 text-primary" />
              </div>
              <div className="mt-2.5 text-3xl font-semibold tabular-nums">
                {manageableProjects.length}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {data.projects.length} total accessible
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Active Working Jobs</span>
                <Layers className="size-4 text-blue-500" />
              </div>
              <div className="mt-2.5 text-3xl font-semibold tabular-nums">
                {totalWorkingJobs}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {data.statusTotals.IN_PROGRESS} currently in progress
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Workspace Users</span>
                <Users className="size-4 text-emerald-500" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="text-3xl font-semibold tabular-nums">
                  {data.workspaceUsers.length}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  {onlineUsersCount} online
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                <Link
                  href="/team"
                  className="font-medium text-primary hover:underline"
                >
                  Open Team Directory →
                </Link>
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Overdue / Completed</span>
                <AlertTriangle
                  className={cn(
                    "size-4",
                    totalOverdueJobs > 0
                      ? "text-red-500"
                      : "text-emerald-500"
                  )}
                />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span
                  className={cn(
                    "text-3xl font-semibold tabular-nums",
                    totalOverdueJobs > 0 && "text-red-600 dark:text-red-400"
                  )}
                >
                  {totalOverdueJobs}
                </span>
                <span className="text-xs text-muted-foreground">
                  overdue · {data.statusTotals.DONE} done
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Across {data.statusTotals.total} total issues
              </p>
            </div>
          </div>

          {/* Primary Users Working Jobs Graph */}
          <UsersWorkloadChart
            workloads={data.workloads}
            onAllotUser={(uid) => openAllotForUser(uid)}
          />

          {/* Secondary Charts */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <StatusDonutChart
              totals={data.statusTotals}
              title="Managed Projects Status"
              subtitle="Completion rate across managed boards"
            />
            <PriorityBreakdownChart priorityTotals={data.priorityTotals} />
          </div>
        </>
      ) : (
        <>
          {/* Normal User / Personal Contributor KPIs */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Assigned to Me</span>
                <Layers className="size-4 text-primary" />
              </div>
              <div className="mt-2.5 text-3xl font-semibold tabular-nums">
                {myStatusTotals.counts.total}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Across {data.projects.length}{" "}
                {data.projects.length === 1 ? "project" : "projects"}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>In Progress</span>
                <Layers className="size-4 text-blue-500" />
              </div>
              <div className="mt-2.5 text-3xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                {myStatusTotals.counts.IN_PROGRESS}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {myStatusTotals.counts.IN_REVIEW} in review
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Completed</span>
                <CheckCircle2 className="size-4 text-emerald-500" />
              </div>
              <div className="mt-2.5 text-3xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {myStatusTotals.counts.DONE}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {myStatusTotals.counts.TODO} queued in To Do
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>My Active Time</span>
                <Clock className="size-4 text-primary" />
              </div>
              <div className="mt-2.5 text-3xl font-semibold tabular-nums">
                {formatWorkedDuration(data.session.user.workedSecondsToday)}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Today · {formatWorkedDuration(data.session.user.totalWorkedSeconds)}{" "}
                total across {data.projects.length}{" "}
                {data.projects.length === 1 ? "project" : "projects"}
              </p>
            </div>
          </div>

          {/* Personal Charts */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <StatusDonutChart
              totals={myStatusTotals.counts}
              title="My Work Breakdown"
              subtitle="Status across tickets assigned to you"
            />
            <PriorityBreakdownChart priorityTotals={myStatusTotals.priorities} />
          </div>

          {/* Assigned Work Queue */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 className="text-base font-semibold tracking-tight">
                  My Assigned Jobs
                </h2>
                <p className="text-xs text-muted-foreground">
                  Jump directly to a project board to update status or comment.
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {(["ALL", "IN_PROGRESS", "IN_REVIEW", "TODO", "DONE"] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setMyFilter(st)}
                      className={cn(
                        "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                        myFilter === st
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted/60 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {st === "ALL" ? "All" : st.replace("_", " ")}
                    </button>
                  )
                )}
              </div>
            </div>

            {filteredMyTasks.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                {data.myTasks.length === 0
                  ? "No tickets are assigned to you yet."
                  : "No assigned tickets match this status filter."}
              </div>
            ) : (
              <div className="mt-4 divide-y divide-border">
                {filteredMyTasks.map((t) => {
                  const isOverdue =
                    todayMs !== null &&
                    t.dueDate !== null &&
                    t.status !== "DONE" &&
                    new Date(t.dueDate).getTime() < todayMs;

                  return (
                    <Link
                      key={t.id}
                      href={`/projects/${t.projectId}`}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 transition-colors hover:bg-muted/35 sm:px-2"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <IssueTypeIcon type={t.type} />
                        <span className="font-mono text-xs font-semibold text-primary">
                          {t.projectKey}-{t.issueNumber}
                        </span>
                        <span className="truncate text-sm font-medium text-foreground">
                          {t.title}
                        </span>
                        <span className="hidden rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">
                          {t.projectName}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        {t.dueDate && (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px]",
                              isOverdue
                                ? "bg-red-500/15 font-medium text-red-600 dark:text-red-400"
                                : "text-muted-foreground"
                            )}
                          >
                            <Calendar className="size-3" />
                            {format(new Date(t.dueDate), "MMM d")}
                          </span>
                        )}
                        <StatusBadge status={t.status} />
                        <PriorityBadge priority={t.priority} />
                        <ArrowUpRight className="size-4 text-muted-foreground" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Projects Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              Project Workspaces
            </h2>
            <p className="text-xs text-muted-foreground">
              Open a board, browse tabular issues, or manage members and settings.
            </p>
          </div>
        </div>
        <ProjectGrid initialProjects={data.projects} />
      </section>

      {data.isLead && (
        <AllotWorkModal
          key={`${allotKey}-${allotUserId ?? "none"}`}
          open={allotOpen}
          onOpenChange={setAllotOpen}
          projects={manageableProjects}
          users={data.workspaceUsers}
          defaultAssigneeId={allotUserId}
        />
      )}
    </div>
  );
}
