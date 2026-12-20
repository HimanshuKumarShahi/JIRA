"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderKanban, ListTodo, Settings, Users } from "lucide-react";
import type { ProjectDetail } from "@/lib/types";
import { RoleBadge } from "@/components/shared/issue-badges";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { cn } from "@/lib/utils";

export function ProjectHeader({
  project,
  actions,
}: {
  project: ProjectDetail;
  actions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const base = `/projects/${project.id}`;

  const tabs = [
    { href: base, label: "Board", icon: FolderKanban, show: true },
    { href: `${base}/list`, label: "List", icon: ListTodo, show: true },
    { href: `${base}/members`, label: "Members", icon: Users, show: true },
    {
      href: `${base}/settings`,
      label: "Settings",
      icon: Settings,
      show: project.currentRole === "ADMIN",
    },
  ].filter((t) => t.show);

  return (
    <header className="border-b border-border bg-background/90 backdrop-blur-sm">
      <div className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/projects"
                className="text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Projects
              </Link>
              <span className="text-xs text-muted-foreground">/</span>
              <span className="rounded border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                {project.key}
              </span>
              <RoleBadge role={project.currentRole} />
            </div>
            <h1 className="truncate text-2xl font-semibold tracking-tight">
              {project.name}
            </h1>
            {project.description && (
              <p className="max-w-2xl text-sm text-muted-foreground">
                {project.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggle className="hidden sm:inline-flex" />
            {actions}
          </div>
        </div>

        <nav
          className="mt-4 flex items-center gap-1 overflow-x-auto"
          aria-label="Project sections"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors",
                  active
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                )}
              >
                <Icon className="size-4" />
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
