"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FolderKanban,
  Layers,
  ListTodo,
  Loader2,
  MoreHorizontal,
  Search,
  Settings,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { deleteProject } from "@/actions/project-actions";
import { getInitials } from "@/lib/constants";
import type { ProjectCardData } from "@/lib/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { RoleBadge } from "@/components/shared/issue-badges";
import { CreateProjectModal } from "@/components/projects/CreateProjectModal";

export function ProjectGrid({
  initialProjects,
}: {
  initialProjects: ProjectCardData[];
}) {
  const router = useRouter();
  const [projects, setProjects] =
    React.useState<ProjectCardData[]>(initialProjects);
  const [prevInitial, setPrevInitial] = React.useState(initialProjects);
  if (prevInitial !== initialProjects) {
    setPrevInitial(initialProjects);
    setProjects(initialProjects);
  }

  const [query, setQuery] = React.useState("");
  const [deleteTarget, setDeleteTarget] =
    React.useState<ProjectCardData | null>(null);
  const [confirmKey, setConfirmKey] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);

  const visibleProjects = React.useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(trimmed) ||
        p.key.toLowerCase().includes(trimmed)
    );
  }, [projects, query]);

  const handleDeleteProject = async () => {
    if (!deleteTarget) return;
    if (confirmKey.trim().toUpperCase() !== deleteTarget.key) {
      toast.error(`Type "${deleteTarget.key}" to confirm deletion.`);
      return;
    }

    setDeleting(true);
    const res = await deleteProject(deleteTarget.id);
    setDeleting(false);

    if (!res.success) {
      toast.error(res.error);
      return;
    }

    setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    toast.success(`Project "${deleteTarget.name}" deleted`);
    setDeleteTarget(null);
    setConfirmKey("");
    router.refresh();
  };

  if (projects.length === 0) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center">
        <div className="mb-4 flex size-12 items-center justify-center rounded-xl border border-border bg-background text-primary">
          <FolderKanban className="size-6" />
        </div>
        <h2 className="text-lg font-semibold tracking-tight">
          No projects yet
        </h2>
        <p className="mt-1.5 mb-6 max-w-sm text-sm text-muted-foreground">
          Create your first project to launch a Kanban board, invite teammates,
          and start tracking issues.
        </p>
        <CreateProjectModal triggerLabel="Create your first project" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Filter projects by name or key..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-8"
            aria-label="Filter projects"
          />
        </div>
        <span className="text-xs text-muted-foreground">
          Showing {visibleProjects.length} of {projects.length}{" "}
          {projects.length === 1 ? "project" : "projects"}
        </span>
      </div>

      {visibleProjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          No projects match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleProjects.map((project) => {
            const donePct =
              project.taskCounts.total > 0
                ? Math.round(
                    (project.taskCounts.DONE / project.taskCounts.total) * 100
                  )
                : 0;

            return (
              <div
                key={project.id}
                className="group relative flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-xs transition-colors hover:border-primary/45"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                        {project.key}
                      </span>
                      <RoleBadge role={project.role} />
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            className="text-muted-foreground hover:text-foreground"
                            aria-label={`Actions for ${project.name}`}
                          />
                        }
                      >
                        <MoreHorizontal className="size-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem
                          onClick={() =>
                            router.push(`/projects/${project.id}`)
                          }
                        >
                          <FolderKanban className="size-4" />
                          Open Board
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            router.push(`/projects/${project.id}/list`)
                          }
                        >
                          <ListTodo className="size-4" />
                          Issues List
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            router.push(`/projects/${project.id}/members`)
                          }
                        >
                          <Users className="size-4" />
                          Members
                        </DropdownMenuItem>
                        {project.role === "ADMIN" && (
                          <>
                            <DropdownMenuItem
                              onClick={() =>
                                router.push(`/projects/${project.id}/settings`)
                              }
                            >
                              <Settings className="size-4" />
                              Settings
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => {
                                setConfirmKey("");
                                setDeleteTarget(project);
                              }}
                            >
                              <Trash2 className="size-4" />
                              Delete Project
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <Link
                    href={`/projects/${project.id}`}
                    className="mt-3 block focus:outline-none"
                  >
                    <h3 className="text-base font-semibold tracking-tight text-foreground group-hover:text-primary">
                      {project.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-muted-foreground">
                      {project.description || "No description provided."}
                    </p>
                  </Link>
                </div>

                <Link
                  href={`/projects/${project.id}`}
                  className="mt-5 block space-y-4 focus:outline-none"
                >
                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="size-3.5" />
                        {project.taskCounts.total}{" "}
                        {project.taskCounts.total === 1 ? "issue" : "issues"}
                      </span>
                      <span className="font-medium text-foreground">
                        {donePct}% done
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${donePct}%` }}
                      />
                    </div>
                  </div>

                  {/* Task count pills */}
                  <div className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
                    <div className="rounded-md bg-muted/60 py-1">
                      <div className="font-semibold text-foreground">
                        {project.taskCounts.TODO}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        To Do
                      </div>
                    </div>
                    <div className="rounded-md bg-blue-500/10 py-1">
                      <div className="font-semibold text-blue-600 dark:text-blue-400">
                        {project.taskCounts.IN_PROGRESS}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Active
                      </div>
                    </div>
                    <div className="rounded-md bg-amber-500/10 py-1">
                      <div className="font-semibold text-amber-600 dark:text-amber-400">
                        {project.taskCounts.IN_REVIEW}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Review
                      </div>
                    </div>
                    <div className="rounded-md bg-emerald-500/10 py-1">
                      <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {project.taskCounts.DONE}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Done
                      </div>
                    </div>
                  </div>

                  {/* Members Stack */}
                  <div className="flex items-center justify-between border-t border-border/60 pt-3">
                    <div className="flex -space-x-2">
                      {project.members.slice(0, 5).map((member) => (
                        <Avatar
                          key={member.id}
                          size="sm"
                          className="ring-2 ring-card"
                        >
                          {member.image && (
                            <AvatarImage
                              src={member.image}
                              alt={member.name}
                            />
                          )}
                          <AvatarFallback className="text-[10px]">
                            {getInitials(member.name, member.email)}
                          </AvatarFallback>
                        </Avatar>
                      ))}
                      {project.members.length > 5 && (
                        <span className="flex size-6 items-center justify-center rounded-full bg-muted text-[10px] font-medium ring-2 ring-card">
                          +{project.members.length - 5}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {project.members.length}{" "}
                      {project.members.length === 1 ? "member" : "members"}
                    </span>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      )}

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(next) => {
          if (!next) {
            setDeleteTarget(null);
            setConfirmKey("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete &ldquo;{deleteTarget?.name}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes all tasks, comments, and member access for this project. Type{" "}
              <span className="font-mono font-semibold text-foreground">
                {deleteTarget?.key}
              </span>{" "}
              to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            placeholder={deleteTarget?.key}
            value={confirmKey}
            onChange={(e) => setConfirmKey(e.target.value.toUpperCase())}
            className="font-mono uppercase"
          />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDeleteProject}
              disabled={
                deleting ||
                !deleteTarget ||
                confirmKey.trim().toUpperCase() !== deleteTarget.key
              }
            >
              {deleting && <Loader2 className="size-4 animate-spin" />}
              Delete Project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
