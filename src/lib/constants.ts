import type {
  Designation,
  IssueType,
  Priority,
  ProjectRole,
  Status,
} from "@/generated/prisma/enums";

export const STATUS_OPTIONS: {
  value: Status;
  label: string;
  dotClass: string;
  badgeClass: string;
}[] = [
  {
    value: "TODO",
    label: "To Do",
    dotClass: "bg-slate-400 dark:bg-slate-500",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700",
  },
  {
    value: "IN_PROGRESS",
    label: "In Progress",
    dotClass: "bg-blue-500",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
  },
  {
    value: "IN_REVIEW",
    label: "In Review",
    dotClass: "bg-amber-500",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  },
  {
    value: "DONE",
    label: "Done",
    dotClass: "bg-emerald-500",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
];

export const PRIORITY_OPTIONS: {
  value: Priority;
  label: string;
  badgeClass: string;
  iconClass: string;
  rank: number;
}[] = [
  {
    value: "URGENT",
    label: "Urgent",
    badgeClass: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/70",
    iconClass: "text-red-600 dark:text-red-400",
    rank: 0,
  },
  {
    value: "HIGH",
    label: "High",
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/70",
    iconClass: "text-orange-600 dark:text-orange-400",
    rank: 1,
  },
  {
    value: "MEDIUM",
    label: "Medium",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
    iconClass: "text-amber-600 dark:text-amber-400",
    rank: 2,
  },
  {
    value: "LOW",
    label: "Low",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700",
    iconClass: "text-slate-500 dark:text-slate-400",
    rank: 3,
  },
];

export const ISSUE_TYPE_OPTIONS: {
  value: IssueType;
  label: string;
  iconClass: string;
}[] = [
  { value: "TASK", label: "Task", iconClass: "text-blue-500" },
  { value: "BUG", label: "Bug", iconClass: "text-red-500" },
  { value: "FEATURE", label: "Feature", iconClass: "text-purple-500" },
  { value: "STORY", label: "Story", iconClass: "text-emerald-500" },
];

export const DESIGNATION_OPTIONS: { value: Designation; label: string }[] = [
  { value: "SOFTWARE_DEVELOPER", label: "Software Developer" },
  { value: "WEB_DEVELOPER", label: "Web Developer" },
  { value: "UI_UX_DESIGNER", label: "UI/UX Designer" },
  { value: "QA_ENGINEER", label: "QA Engineer" },
  { value: "DEVOPS_ENGINEER", label: "DevOps Engineer" },
  { value: "PRODUCT_MANAGER", label: "Product Manager" },
];

export const PROJECT_ROLE_OPTIONS: {
  value: ProjectRole;
  label: string;
  description: string;
  badgeClass: string;
}[] = [
  {
    value: "ADMIN",
    label: "Admin",
    description: "Full access including roles, settings, and deletion",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
  },
  {
    value: "PROJECT_MANAGER",
    label: "Project Manager",
    description: "Manage issues, delete tasks, and invite/remove members",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
  },
  {
    value: "DEVELOPER",
    label: "Developer",
    description: "Create, move, and edit assigned issues; comment",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
  {
    value: "VIEWER",
    label: "Viewer",
    description: "Read-only board access and commenting",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700",
  },
];

export const STATUS_MAP = Object.fromEntries(
  STATUS_OPTIONS.map((o) => [o.value, o])
) as Record<Status, (typeof STATUS_OPTIONS)[number]>;

export const PRIORITY_MAP = Object.fromEntries(
  PRIORITY_OPTIONS.map((o) => [o.value, o])
) as Record<Priority, (typeof PRIORITY_OPTIONS)[number]>;

export const ISSUE_TYPE_MAP = Object.fromEntries(
  ISSUE_TYPE_OPTIONS.map((o) => [o.value, o])
) as Record<IssueType, (typeof ISSUE_TYPE_OPTIONS)[number]>;

export const DESIGNATION_MAP = Object.fromEntries(
  DESIGNATION_OPTIONS.map((o) => [o.value, o.label])
) as Record<Designation, string>;

export const PROJECT_ROLE_MAP = Object.fromEntries(
  PROJECT_ROLE_OPTIONS.map((o) => [o.value, o])
) as Record<ProjectRole, (typeof PROJECT_ROLE_OPTIONS)[number]>;

export function getInitials(name: string | null | undefined, email?: string) {
  const source = name?.trim() || email?.trim() || "?";
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function generateProjectKey(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .toUpperCase();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return words[0].slice(0, 4);
  const acronym = words.map((w) => w[0]).join("");
  if (acronym.length >= 2) return acronym.slice(0, 6);
  return words.join("").slice(0, 4);
}
