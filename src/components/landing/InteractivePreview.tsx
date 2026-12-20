"use client";

import * as React from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowUp,
  BarChart3,
  Bookmark,
  Bug,
  CheckSquare,
  Clock,
  Kanban,
  ListTodo,
  Lock,
  MessageSquare,
  Minus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

type DemoStatus = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";

interface DemoIssue {
  key: string;
  title: string;
  type: "TASK" | "BUG" | "FEATURE" | "STORY";
  priority: "URGENT" | "HIGH" | "MEDIUM";
  status: DemoStatus;
  assignee: string;
  comments: number;
}

const INITIAL_DEMO_ISSUES: DemoIssue[] = [
  {
    key: "CORE-11",
    title: "Enforce project role checks on task mutations",
    type: "TASK",
    priority: "HIGH",
    status: "IN_PROGRESS",
    assignee: "AR",
    comments: 4,
  },
  {
    key: "CORE-12",
    title: "Fix column index drift on cross-status drag",
    type: "BUG",
    priority: "URGENT",
    status: "TODO",
    assignee: "MK",
    comments: 2,
  },
  {
    key: "CORE-14",
    title: "Verify signup emails with 6-digit OTP key",
    type: "FEATURE",
    priority: "HIGH",
    status: "IN_REVIEW",
    assignee: "HS",
    comments: 3,
  },
  {
    key: "CORE-15",
    title: "Add tabular issue sorting by due date",
    type: "STORY",
    priority: "MEDIUM",
    status: "DONE",
    assignee: "AR",
    comments: 1,
  },
  {
    key: "CORE-16",
    title: "Audit GitHub OAuth callback scope for emails",
    type: "TASK",
    priority: "MEDIUM",
    status: "TODO",
    assignee: "JD",
    comments: 0,
  },
];

const DEMO_WORKLOAD = [
  {
    name: "Alex Rivera",
    role: "Software Developer",
    online: true,
    hours: "4h 20m",
    inProgress: 2,
    inReview: 1,
    todo: 1,
  },
  {
    name: "Maya Kapoor",
    role: "QA Engineer",
    online: true,
    hours: "3h 45m",
    inProgress: 1,
    inReview: 2,
    todo: 1,
  },
  {
    name: "Jordan Diaz",
    role: "DevOps Engineer",
    online: false,
    hours: "2h 10m",
    lastSeen: "18m ago",
    inProgress: 1,
    inReview: 0,
    todo: 2,
  },
];

const COLUMNS: { id: DemoStatus; label: string; dot: string; accent: string }[] = [
  { id: "TODO", label: "To Do", dot: "bg-slate-400", accent: "border-t-slate-400" },
  { id: "IN_PROGRESS", label: "In Progress", dot: "bg-blue-500", accent: "border-t-blue-500" },
  { id: "IN_REVIEW", label: "In Review", dot: "bg-amber-500", accent: "border-t-amber-500" },
  { id: "DONE", label: "Done", dot: "bg-emerald-500", accent: "border-t-emerald-500" },
];

const NEXT_STATUS: Record<DemoStatus, DemoStatus> = {
  TODO: "IN_PROGRESS",
  IN_PROGRESS: "IN_REVIEW",
  IN_REVIEW: "DONE",
  DONE: "TODO",
};

function DemoTypeIcon({ type }: { type: DemoIssue["type"] }) {
  switch (type) {
    case "BUG":
      return <Bug className="size-3.5 text-red-500" />;
    case "FEATURE":
      return <Sparkles className="size-3.5 text-purple-500" />;
    case "STORY":
      return <Bookmark className="size-3.5 text-emerald-500" />;
    default:
      return <CheckSquare className="size-3.5 text-blue-500" />;
  }
}

function DemoPriority({ priority }: { priority: DemoIssue["priority"] }) {
  if (priority === "URGENT") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300">
        <AlertCircle className="size-2.5" /> Urgent
      </span>
    );
  }
  if (priority === "HIGH") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-medium text-orange-700 dark:border-orange-900/70 dark:bg-orange-950/60 dark:text-orange-300">
        <ArrowUp className="size-2.5" /> High
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-300">
      <Minus className="size-2.5" /> Medium
    </span>
  );
}

export function InteractivePreview() {
  const [tab, setTab] = React.useState<"board" | "workload" | "list" | "roles">(
    "board"
  );
  const [issues, setIssues] = React.useState<DemoIssue[]>(INITIAL_DEMO_ISSUES);

  const cycleIssueStatus = (key: string) => {
    setIssues((prev) =>
      prev.map((item) =>
        item.key === key
          ? { ...item, status: NEXT_STATUS[item.status] }
          : item
      )
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-black/5 dark:shadow-black/35">
      {/* Workspace Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="rounded border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
            CORE
          </span>
          <span className="text-sm font-semibold">Platform Core</span>
          <span className="hidden text-xs text-muted-foreground sm:inline">
            · Click any ticket to advance its status
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Preview modes"
          className="inline-flex flex-wrap rounded-lg border border-border bg-background p-0.5"
        >
          {[
            { id: "board" as const, label: "Board", icon: Kanban },
            { id: "workload" as const, label: "Workload", icon: BarChart3 },
            { id: "list" as const, label: "List", icon: ListTodo },
            { id: "roles" as const, label: "Roles", icon: ShieldCheck },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "relative inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  active
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="previewActiveTab"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-primary"
                  />
                )}
                <Icon className="relative z-10 size-3.5" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview Body */}
      <div className="p-4">
        {tab === "board" && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            {COLUMNS.map((col) => {
              const colItems = issues.filter((i) => i.status === col.id);
              return (
                <div
                  key={col.id}
                  className={cn(
                    "flex min-h-[250px] flex-col rounded-lg border border-border/70 border-t-2 bg-muted/35 p-2.5",
                    col.accent
                  )}
                >
                  <div className="mb-2.5 flex items-center justify-between px-1">
                    <div className="flex items-center gap-1.5">
                      <span className={cn("size-2 rounded-full", col.dot)} />
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {col.label}
                      </span>
                    </div>
                    <span className="rounded-full border border-border bg-background px-1.5 text-[10px] font-medium text-muted-foreground">
                      {colItems.length}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {colItems.map((issue) => (
                      <motion.button
                        layout
                        key={issue.key}
                        type="button"
                        onClick={() => cycleIssueStatus(issue.key)}
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.99 }}
                        title="Click to move to next status"
                        className="w-full rounded-md border border-border bg-card p-2.5 text-left transition-colors hover:border-primary/50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-muted-foreground">
                            <DemoTypeIcon type={issue.type} />
                            {issue.key}
                          </span>
                          <DemoPriority priority={issue.priority} />
                        </div>
                        <p className="mt-1.5 text-xs font-medium leading-snug text-foreground">
                          {issue.title}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between text-[10px] text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="size-3" />
                            {issue.comments}
                          </span>
                          <span className="flex size-5 items-center justify-center rounded-full bg-muted font-medium text-foreground">
                            {issue.assignee}
                          </span>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "workload" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Admin View — Live Presence, Working Hours &amp; Open Jobs</span>
              <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                Hidden from non-admin users
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {DEMO_WORKLOAD.map((member) => {
                const total =
                  member.inProgress + member.inReview + member.todo;
                return (
                  <div
                    key={member.name}
                    className="rounded-lg border border-border bg-muted/25 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold">{member.name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {member.role}
                        </div>
                      </div>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                          member.online
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "border-border bg-muted text-muted-foreground"
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            member.online ? "bg-emerald-500" : "bg-slate-400"
                          )}
                        />
                        {member.online ? "Online" : `Last seen ${member.lastSeen}`}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <Clock className="size-3.5 text-primary" />
                        <span className="font-mono font-semibold text-foreground">
                          {member.hours}
                        </span>{" "}
                        today
                      </span>
                      <span className="font-mono font-medium">{total} jobs</span>
                    </div>

                    <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="bg-blue-500"
                        style={{ width: `${(member.inProgress / 5) * 100}%` }}
                      />
                      <div
                        className="bg-amber-500"
                        style={{ width: `${(member.inReview / 5) * 100}%` }}
                      />
                      <div
                        className="bg-slate-400"
                        style={{ width: `${(member.todo / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "list" && (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Key</th>
                  <th className="px-3 py-2 font-medium">Summary</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Priority</th>
                  <th className="px-3 py-2 font-medium text-right">Assignee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {issues.map((issue) => (
                  <tr
                    key={issue.key}
                    onClick={() => cycleIssueStatus(issue.key)}
                    className="cursor-pointer hover:bg-muted/40"
                  >
                    <td className="px-3 py-2.5 font-mono text-muted-foreground">
                      {issue.key}
                    </td>
                    <td className="px-3 py-2.5 font-medium">{issue.title}</td>
                    <td className="px-3 py-2.5">
                      <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-medium">
                        {COLUMNS.find((c) => c.id === issue.status)?.label}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <DemoPriority priority={issue.priority} />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-muted-foreground">
                      {issue.assignee}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "roles" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                role: "ADMIN",
                desc: "Owns settings, roles, presence/working-hours visibility, and full job allotment.",
              },
              {
                role: "PROJECT_MANAGER",
                desc: "Allots tickets to any user, views team workload & status, deletes issues, manages members.",
              },
              {
                role: "DEVELOPER",
                desc: "Creates issues, drags cards across columns, and edits assigned or unassigned tickets.",
              },
              {
                role: "VIEWER",
                desc: "Reads boards, tables, and members; collaborates via comments without modifying state.",
              },
            ].map((r) => (
              <div
                key={r.role}
                className="rounded-lg border border-border bg-muted/30 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-primary">
                    {r.role}
                  </span>
                  <Lock className="size-3.5 text-muted-foreground" />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {r.desc}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
