"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronsUpDown,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  UserCircle,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { DESIGNATION_MAP, getInitials } from "@/lib/constants";
import type { ProjectNavItem, UserSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Sidebar, SidebarBody, useSidebar } from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BrandLogo } from "@/components/shared/issue-badges";
import { PresenceTracker } from "@/components/shared/presence-tracker";
import { ThemeToggle } from "@/components/shared/theme-toggle";

const SIDEBAR_STORAGE_KEY = "jiraflow-sidebar-open";
const sidebarListeners = new Set<() => void>();

function subscribeSidebarStore(callback: () => void) {
  sidebarListeners.add(callback);
  return () => sidebarListeners.delete(callback);
}

function getSidebarSnapshot(): boolean {
  if (typeof window === "undefined") return true;
  const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
  return stored === null ? true : stored === "true";
}

function setSidebarStored(next: boolean) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
  }
  for (const listener of sidebarListeners) {
    listener();
  }
}

function NavItem({
  href,
  label,
  icon,
  active,
  collapsed,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  collapsed: boolean;
}) {
  const { setMobileOpen } = useSidebar();
  return (
    <Link
      href={href}
      title={collapsed ? label : undefined}
      onClick={() => setMobileOpen(false)}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
        collapsed && "justify-center px-2",
        active
          ? "bg-primary/10 text-primary dark:bg-primary/15"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      <span className="flex size-4 shrink-0 items-center justify-center">
        {icon}
      </span>
      {!collapsed && <span className="truncate">{label}</span>}
    </Link>
  );
}

function SidebarInner({
  user,
  projects,
  activeProjectId,
  isLead,
}: {
  user: UserSummary;
  projects: ProjectNavItem[];
  activeProjectId?: string;
  isLead: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { open, setOpen, mobileOpen, setMobileOpen } = useSidebar();
  const [signingOut, setSigningOut] = React.useState(false);

  const collapsed = !open && !mobileOpen;

  const activeProject = activeProjectId
    ? projects.find((p) => p.id === activeProjectId)
    : undefined;

  const handleToggleSidebar = () => {
    const next = !open;
    setOpen(next);
    setSidebarStored(next);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/presence/offline", { method: "POST" }).catch(() => {});
      await authClient.signOut();
      toast.success("Signed out");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out");
      setSigningOut(false);
    }
  };

  return (
    <div className="flex h-full flex-col justify-between gap-4 overflow-y-auto overflow-x-hidden">
      <div className="flex flex-col gap-4">
        {/* Brand + Collapse Toggle */}
        <div
          className={cn(
            "flex items-center gap-2",
            collapsed ? "flex-col justify-center" : "justify-between"
          )}
        >
          <Link
            href="/projects"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <BrandLogo className="size-7" />
            {!collapsed && (
              <span className="truncate font-semibold tracking-tight text-foreground">
                JiraFlow
              </span>
            )}
          </Link>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleToggleSidebar}
            className="hidden md:inline-flex text-muted-foreground hover:text-foreground"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" />
            ) : (
              <PanelLeftClose className="size-4" />
            )}
          </Button>
        </div>

        {/* Project Switcher */}
        {projects.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                "flex w-full items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-2 text-left text-sm transition-colors hover:bg-muted",
                collapsed && "justify-center px-1.5"
              )}
              title={
                collapsed
                  ? activeProject?.name || "Switch project"
                  : undefined
              }
            >
              <span className="flex size-5 shrink-0 items-center justify-center rounded bg-primary/10 font-mono text-[10px] font-semibold text-primary">
                {activeProject ? activeProject.key.slice(0, 2) : "WS"}
              </span>
              {!collapsed && (
                <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                  <span className="truncate font-medium">
                    {activeProject ? activeProject.name : "Switch project"}
                  </span>
                  <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
                </span>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-60" align="start">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Your Projects</DropdownMenuLabel>
                {projects.map((p) => (
                  <DropdownMenuItem
                    key={p.id}
                    onClick={() => {
                      setMobileOpen(false);
                      router.push(`/projects/${p.id}`);
                    }}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                        {p.key}
                      </span>
                      <span className="truncate">{p.name}</span>
                    </span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  setMobileOpen(false);
                  router.push("/projects");
                }}
              >
                <LayoutDashboard className="size-4" />
                View all projects
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Workspace Navigation */}
        <nav className="flex flex-col gap-1" aria-label="Workspace navigation">
          <NavItem
            href="/projects"
            label={isLead ? "Dashboard" : "My Workspace"}
            icon={<LayoutDashboard className="size-4" />}
            active={pathname === "/projects"}
            collapsed={collapsed}
          />
          {isLead && (
            <NavItem
              href="/team"
              label="Team & Workload"
              icon={<Users className="size-4" />}
              active={pathname === "/team"}
              collapsed={collapsed}
            />
          )}
          <NavItem
            href="/profile"
            label="Profile"
            icon={<UserCircle className="size-4" />}
            active={pathname === "/profile"}
            collapsed={collapsed}
          />
        </nav>

        {/* Active Project Navigation */}
        {activeProject && (
          <div className="flex flex-col gap-1 border-t border-border/70 pt-3">
            {!collapsed && (
              <span className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {activeProject.key} Workspace
              </span>
            )}
            <NavItem
              href={`/projects/${activeProject.id}`}
              label="Board"
              icon={<FolderKanban className="size-4" />}
              active={pathname === `/projects/${activeProject.id}`}
              collapsed={collapsed}
            />
            <NavItem
              href={`/projects/${activeProject.id}/list`}
              label="Issues List"
              icon={<ListTodo className="size-4" />}
              active={pathname === `/projects/${activeProject.id}/list`}
              collapsed={collapsed}
            />
            <NavItem
              href={`/projects/${activeProject.id}/members`}
              label="Members"
              icon={<Users className="size-4" />}
              active={pathname === `/projects/${activeProject.id}/members`}
              collapsed={collapsed}
            />
            {activeProject.role === "ADMIN" && (
              <NavItem
                href={`/projects/${activeProject.id}/settings`}
                label="Settings"
                icon={<Settings className="size-4" />}
                active={pathname === `/projects/${activeProject.id}/settings`}
                collapsed={collapsed}
              />
            )}
          </div>
        )}
      </div>

      {/* Footer: Always-visible Theme Toggle + User Profile + Sign Out */}
      <div className="space-y-3 border-t border-border/70 pt-3">
        <div
          className={cn(
            "flex items-center",
            collapsed ? "justify-center" : "justify-between px-1"
          )}
        >
          {!collapsed && (
            <span className="text-xs font-medium text-muted-foreground">
              Appearance
            </span>
          )}
          <ThemeToggle compact={collapsed} />
        </div>

        <div
          className={cn(
            "flex items-center gap-2.5",
            collapsed ? "justify-center" : "px-1"
          )}
        >
          <Avatar size="sm" className="shrink-0">
            {user.image && <AvatarImage src={user.image} alt={user.name} />}
            <AvatarFallback>{getInitials(user.name, user.email)}</AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-xs font-semibold text-foreground">
                {user.name}
              </span>
              <span className="truncate text-[10px] text-muted-foreground">
                {DESIGNATION_MAP[user.designation]}
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          title={collapsed ? "Sign out" : undefined}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50",
            collapsed && "justify-center px-2"
          )}
        >
          <LogOut className="size-4 shrink-0" />
          {!collapsed && (
            <span>{signingOut ? "Signing out..." : "Sign out"}</span>
          )}
        </button>
      </div>
    </div>
  );
}

export function AppShell({
  user,
  projects,
  activeProjectId,
  isLead = false,
  children,
}: {
  user: UserSummary;
  projects: ProjectNavItem[];
  activeProjectId?: string;
  isLead?: boolean;
  children: React.ReactNode;
}) {
  const storedOpen = React.useSyncExternalStore(
    subscribeSidebarStore,
    getSidebarSnapshot,
    () => true
  );

  const handleSetOpen: React.Dispatch<React.SetStateAction<boolean>> = (
    value
  ) => {
    const next = typeof value === "function" ? value(storedOpen) : value;
    setSidebarStored(next);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-background md:flex-row">
      <PresenceTracker />
      <Sidebar open={storedOpen} setOpen={handleSetOpen}>
        <SidebarBody
          className="md:sticky md:top-0 md:h-screen md:px-3 md:py-4"
          mobileHeader={
            <div className="flex items-center gap-3">
              <Link href="/projects" className="flex items-center gap-2">
                <BrandLogo className="size-7" />
                <span className="font-semibold tracking-tight">JiraFlow</span>
              </Link>
              <ThemeToggle compact />
            </div>
          }
        >
          <SidebarInner
            user={user}
            projects={projects}
            activeProjectId={activeProjectId}
            isLead={isLead}
          />
        </SidebarBody>
      </Sidebar>
      <main className="min-w-0 flex-1 overflow-x-hidden">{children}</main>
    </div>
  );
}
