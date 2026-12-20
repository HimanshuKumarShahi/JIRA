"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, BarChart3, PieChart, UserPlus } from "lucide-react";
import { DESIGNATION_MAP, getInitials } from "@/lib/constants";
import type { UserWorkloadItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  PresenceStatusPill,
  WorkingHoursPill,
} from "@/components/shared/presence-badge";

export function StatusDonutChart({
  totals,
  title = "Workflow Distribution",
  subtitle = "Across current workspace scope",
}: {
  totals: {
    TODO: number;
    IN_PROGRESS: number;
    IN_REVIEW: number;
    DONE: number;
    total: number;
  };
  title?: string;
  subtitle?: string;
}) {
  const [hovered, setHovered] = React.useState<string | null>(null);

  const segments = [
    {
      key: "TODO",
      label: "To Do",
      count: totals.TODO,
      stroke: "#94a3b8",
      dotClass: "bg-slate-400",
    },
    {
      key: "IN_PROGRESS",
      label: "In Progress",
      count: totals.IN_PROGRESS,
      stroke: "#3b82f6",
      dotClass: "bg-blue-500",
    },
    {
      key: "IN_REVIEW",
      label: "In Review",
      count: totals.IN_REVIEW,
      stroke: "#f59e0b",
      dotClass: "bg-amber-500",
    },
    {
      key: "DONE",
      label: "Done",
      count: totals.DONE,
      stroke: "#10b981",
      dotClass: "bg-emerald-500",
    },
  ];

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const donePct =
    totals.total > 0 ? Math.round((totals.DONE / totals.total) * 100) : 0;

  let cumulativeOffset = 0;
  const arcs = segments.map((seg) => {
    const ratio = totals.total > 0 ? seg.count / totals.total : 0;
    const length = ratio * circumference;
    const dashOffset = -cumulativeOffset;
    cumulativeOffset += length;
    return { ...seg, length, dashOffset, pct: Math.round(ratio * 100) };
  });

  const activeArc = hovered ? arcs.find((a) => a.key === hovered) : null;

  return (
    <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <PieChart className="size-4 text-muted-foreground" />
      </div>

      <div className="my-5 flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
        <div className="relative flex size-36 shrink-0 items-center justify-center">
          <svg viewBox="0 0 132 132" className="size-full -rotate-90">
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="14"
              className="text-muted/70"
            />
            {totals.total > 0 &&
              arcs.map((arc) => {
                if (arc.count === 0) return null;
                const isActive = hovered === arc.key;
                return (
                  <circle
                    key={arc.key}
                    cx="66"
                    cy="66"
                    r={radius}
                    fill="none"
                    stroke={arc.stroke}
                    strokeWidth={isActive ? 18 : 14}
                    strokeDasharray={`${arc.length} ${circumference}`}
                    strokeDashoffset={arc.dashOffset}
                    strokeLinecap="butt"
                    className="cursor-pointer transition-all duration-200"
                    onMouseEnter={() => setHovered(arc.key)}
                    onMouseLeave={() => setHovered(null)}
                  />
                );
              })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-bold tabular-nums">
              {activeArc ? `${activeArc.pct}%` : `${donePct}%`}
            </span>
            <span className="text-[11px] font-medium text-muted-foreground">
              {activeArc ? activeArc.label : "Completed"}
            </span>
          </div>
        </div>

        <div className="grid w-full max-w-[220px] grid-cols-1 gap-2">
          {arcs.map((arc) => (
            <div
              key={arc.key}
              onMouseEnter={() => setHovered(arc.key)}
              onMouseLeave={() => setHovered(null)}
              className={cn(
                "flex cursor-default items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors",
                hovered === arc.key ? "bg-muted" : "bg-muted/35"
              )}
            >
              <span className="flex items-center gap-2">
                <span className={cn("size-2 rounded-full", arc.dotClass)} />
                <span className="font-medium text-foreground">{arc.label}</span>
              </span>
              <span className="font-mono tabular-nums text-muted-foreground">
                {arc.count}{" "}
                <span className="text-[10px]">({arc.pct}%)</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PriorityBreakdownChart({
  priorityTotals,
}: {
  priorityTotals: {
    URGENT: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
}) {
  const total =
    priorityTotals.URGENT +
    priorityTotals.HIGH +
    priorityTotals.MEDIUM +
    priorityTotals.LOW;

  const rows = [
    {
      key: "URGENT",
      label: "Urgent",
      count: priorityTotals.URGENT,
      barClass: "bg-red-500",
      pillClass: "text-red-600 dark:text-red-400",
    },
    {
      key: "HIGH",
      label: "High",
      count: priorityTotals.HIGH,
      barClass: "bg-orange-500",
      pillClass: "text-orange-600 dark:text-orange-400",
    },
    {
      key: "MEDIUM",
      label: "Medium",
      count: priorityTotals.MEDIUM,
      barClass: "bg-amber-500",
      pillClass: "text-amber-600 dark:text-amber-400",
    },
    {
      key: "LOW",
      label: "Low",
      count: priorityTotals.LOW,
      barClass: "bg-slate-400",
      pillClass: "text-slate-600 dark:text-slate-400",
    },
  ];

  return (
    <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">
            Priority Pressure
          </h3>
          <p className="text-xs text-muted-foreground">
            Issue distribution by urgency level
          </p>
        </div>
        <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-medium text-muted-foreground">
          {total} total
        </span>
      </div>

      <div className="my-5 space-y-3.5">
        {rows.map((row) => {
          const pct = total > 0 ? Math.round((row.count / total) * 100) : 0;
          return (
            <div key={row.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className={cn("font-medium", row.pillClass)}>
                  {row.label}
                </span>
                <span className="font-mono tabular-nums text-muted-foreground">
                  {row.count} ({pct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-300",
                    row.barClass
                  )}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function UsersWorkloadChart({
  workloads,
  onAllotUser,
}: {
  workloads: UserWorkloadItem[];
  onAllotUser?: (userId: string) => void;
}) {
  const [mode, setMode] = React.useState<"active" | "all">("active");
  const [selectedUserId, setSelectedUserId] = React.useState<string | null>(
    workloads[0]?.user.id ?? null
  );

  const maxCount = React.useMemo(() => {
    let max = 1;
    for (const w of workloads) {
      const val = mode === "active" ? w.counts.active : w.counts.total;
      if (val > max) max = val;
    }
    return max;
  }, [workloads, mode]);

  const selected = React.useMemo(
    () => workloads.find((w) => w.user.id === selectedUserId) ?? workloads[0] ?? null,
    [workloads, selectedUserId]
  );

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="size-4 text-primary" />
            <h3 className="text-base font-semibold tracking-tight">
              Team Working Jobs Graph
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Live workload across all registered team members. Click any user bar to inspect their active tickets or allot new work.
          </p>
        </div>

        <div
          role="group"
          aria-label="Chart metric mode"
          className="inline-flex rounded-lg border border-border bg-muted/60 p-0.5 text-xs"
        >
          <button
            type="button"
            onClick={() => setMode("active")}
            className={cn(
              "rounded-md px-2.5 py-1 font-medium transition-colors",
              mode === "active"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Working Jobs (Open)
          </button>
          <button
            type="button"
            onClick={() => setMode("all")}
            className={cn(
              "rounded-md px-2.5 py-1 font-medium transition-colors",
              mode === "all"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            All Assigned
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-blue-500" /> In Progress
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-amber-500" /> In Review
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-slate-400" /> To Do
        </span>
        {mode === "all" && (
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-500" /> Done
          </span>
        )}
      </div>

      {workloads.length === 0 ? (
        <div className="py-12 text-center text-sm text-muted-foreground">
          No team members found yet.
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Bar Chart Rows */}
          <div className="space-y-2.5 lg:col-span-3">
            {workloads.map((item) => {
              const totalShown =
                mode === "active" ? item.counts.active : item.counts.total;
              const isSelected = selected?.user.id === item.user.id;

              const inProgPct = (item.counts.IN_PROGRESS / maxCount) * 100;
              const inRevPct = (item.counts.IN_REVIEW / maxCount) * 100;
              const todoPct = (item.counts.TODO / maxCount) * 100;
              const donePct =
                mode === "all" ? (item.counts.DONE / maxCount) * 100 : 0;

              return (
                <button
                  key={item.user.id}
                  type="button"
                  onClick={() => setSelectedUserId(item.user.id)}
                  className={cn(
                    "w-full rounded-lg border p-3 text-left transition-colors",
                    isSelected
                      ? "border-primary/60 bg-primary/5"
                      : "border-border/70 bg-muted/20 hover:border-border hover:bg-muted/40"
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar size="sm" className="shrink-0">
                        {item.user.image && (
                          <AvatarImage
                            src={item.user.image}
                            alt={item.user.name}
                          />
                        )}
                        <AvatarFallback className="text-[10px]">
                          {getInitials(item.user.name, item.user.email)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-foreground">
                            {item.user.name}
                          </span>
                          <span className="hidden rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">
                            {DESIGNATION_MAP[item.user.designation]}
                          </span>
                        </div>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {item.user.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <PresenceStatusPill
                        presence={item.presence}
                        showLastSeen={false}
                      />
                      {item.overdueCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-400">
                          <AlertTriangle className="size-3" />
                          {item.overdueCount} overdue
                        </span>
                      )}
                      {item.counts.active === 0 ? (
                        <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                          Available
                        </span>
                      ) : (
                        <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                          {totalShown}{" "}
                          <span className="font-sans text-[11px] font-normal text-muted-foreground">
                            {totalShown === 1 ? "job" : "jobs"}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Stacked Horizontal Bar */}
                  <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
                    {inProgPct > 0 && (
                      <div
                        className="h-full bg-blue-500 transition-all duration-300"
                        style={{ width: `${inProgPct}%` }}
                        title={`In Progress: ${item.counts.IN_PROGRESS}`}
                      />
                    )}
                    {inRevPct > 0 && (
                      <div
                        className="h-full bg-amber-500 transition-all duration-300"
                        style={{ width: `${inRevPct}%` }}
                        title={`In Review: ${item.counts.IN_REVIEW}`}
                      />
                    )}
                    {todoPct > 0 && (
                      <div
                        className="h-full bg-slate-400 transition-all duration-300"
                        style={{ width: `${todoPct}%` }}
                        title={`To Do: ${item.counts.TODO}`}
                      />
                    )}
                    {donePct > 0 && (
                      <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${donePct}%` }}
                        title={`Done: ${item.counts.DONE}`}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected User Working Jobs Inspector */}
          <div className="flex flex-col justify-between rounded-xl border border-border bg-muted/25 p-4 lg:col-span-2">
            {selected ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar size="default">
                      {selected.user.image && (
                        <AvatarImage
                          src={selected.user.image}
                          alt={selected.user.name}
                        />
                      )}
                      <AvatarFallback>
                        {getInitials(selected.user.name, selected.user.email)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="text-sm font-semibold">
                        {selected.user.name}
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        {DESIGNATION_MAP[selected.user.designation]} ·{" "}
                        {selected.projectCount}{" "}
                        {selected.projectCount === 1 ? "project" : "projects"}
                      </p>
                    </div>
                  </div>
                  {onAllotUser && (
                    <Button
                      size="xs"
                      onClick={() => onAllotUser(selected.user.id)}
                    >
                      <UserPlus className="size-3.5" />
                      Allot Ticket
                    </Button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/80 px-3 py-2">
                  <PresenceStatusPill presence={selected.presence} />
                  <WorkingHoursPill presence={selected.presence} />
                </div>

                <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
                  <div className="rounded-md bg-background p-2">
                    <div className="font-semibold tabular-nums">
                      {selected.counts.TODO}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      To Do
                    </div>
                  </div>
                  <div className="rounded-md bg-blue-500/10 p-2">
                    <div className="font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                      {selected.counts.IN_PROGRESS}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Working
                    </div>
                  </div>
                  <div className="rounded-md bg-amber-500/10 p-2">
                    <div className="font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                      {selected.counts.IN_REVIEW}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Review
                    </div>
                  </div>
                  <div className="rounded-md bg-emerald-500/10 p-2">
                    <div className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {selected.counts.DONE}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Done
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Active Queue ({selected.activeTickets.length})
                  </div>
                  {selected.activeTickets.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                      No open tickets assigned to {selected.user.name}.
                    </p>
                  ) : (
                    <div className="max-h-[220px] space-y-1.5 overflow-y-auto pr-1">
                      {selected.activeTickets.map((ticket) => (
                        <Link
                          key={ticket.id}
                          href={`/projects/${ticket.projectId}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-xs transition-colors hover:border-primary/50"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-semibold text-primary">
                                {ticket.key}
                              </span>
                              <span className="truncate font-medium text-foreground">
                                {ticket.title}
                              </span>
                            </div>
                            <span className="text-[10px] text-muted-foreground">
                              {ticket.projectName}
                            </span>
                          </div>
                          <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">
                            {ticket.status.replace("_", " ")}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
