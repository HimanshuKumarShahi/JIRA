import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Bookmark,
  Bug,
  CheckSquare,
  Minus,
  Sparkles,
} from "lucide-react";
import type {
  Designation,
  IssueType,
  Priority,
  ProjectRole,
  Status,
} from "@/generated/prisma/enums";
import {
  DESIGNATION_MAP,
  ISSUE_TYPE_MAP,
  PRIORITY_MAP,
  PROJECT_ROLE_MAP,
  STATUS_MAP,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs",
        className
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="size-4.5"
        aria-hidden="true"
      >
        <rect
          x="3"
          y="4"
          width="5"
          height="16"
          rx="1.5"
          fill="currentColor"
          fillOpacity="0.95"
        />
        <rect
          x="9.5"
          y="4"
          width="5"
          height="11"
          rx="1.5"
          fill="currentColor"
          fillOpacity="0.8"
        />
        <rect
          x="16"
          y="4"
          width="5"
          height="7"
          rx="1.5"
          fill="currentColor"
          fillOpacity="0.65"
        />
      </svg>
    </div>
  );
}

export function IssueTypeIcon({
  type,
  className,
}: {
  type: IssueType;
  className?: string;
}) {
  const color = ISSUE_TYPE_MAP[type].iconClass;
  switch (type) {
    case "BUG":
      return <Bug className={cn("size-3.5 shrink-0", color, className)} />;
    case "FEATURE":
      return <Sparkles className={cn("size-3.5 shrink-0", color, className)} />;
    case "STORY":
      return <Bookmark className={cn("size-3.5 shrink-0", color, className)} />;
    case "TASK":
    default:
      return (
        <CheckSquare className={cn("size-3.5 shrink-0", color, className)} />
      );
  }
}

export function PriorityBadge({
  priority,
  className,
}: {
  priority: Priority;
  className?: string;
}) {
  const meta = PRIORITY_MAP[priority];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none",
        meta.badgeClass,
        className
      )}
    >
      <PriorityIcon priority={priority} className="size-3" />
      {meta.label}
    </span>
  );
}

export function PriorityIcon({
  priority,
  className,
}: {
  priority: Priority;
  className?: string;
}) {
  const color = PRIORITY_MAP[priority].iconClass;
  switch (priority) {
    case "URGENT":
      return (
        <AlertCircle className={cn("size-3.5 shrink-0", color, className)} />
      );
    case "HIGH":
      return <ArrowUp className={cn("size-3.5 shrink-0", color, className)} />;
    case "LOW":
      return <ArrowDown className={cn("size-3.5 shrink-0", color, className)} />;
    case "MEDIUM":
    default:
      return <Minus className={cn("size-3.5 shrink-0", color, className)} />;
  }
}

export function StatusBadge({
  status,
  className,
}: {
  status: Status;
  className?: string;
}) {
  const meta = STATUS_MAP[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none whitespace-nowrap",
        meta.badgeClass,
        className
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dotClass)} />
      {meta.label}
    </span>
  );
}

export function RoleBadge({
  role,
  className,
}: {
  role: ProjectRole;
  className?: string;
}) {
  const meta = PROJECT_ROLE_MAP[role];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none whitespace-nowrap",
        meta.badgeClass,
        className
      )}
    >
      {meta.label}
    </span>
  );
}

export function DesignationBadge({
  designation,
  className,
}: {
  designation: Designation;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground whitespace-nowrap",
        className
      )}
    >
      {DESIGNATION_MAP[designation]}
    </span>
  );
}
