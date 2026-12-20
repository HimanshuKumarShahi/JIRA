"use client";

import * as React from "react";
import { format } from "date-fns";
import {
  ArrowUpDown,
  Calendar,
  Loader2,
  MessageSquare,
  Plus,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { deleteTask } from "@/actions/task-actions";
import { PRIORITY_MAP, getInitials } from "@/lib/constants";
import type {
  BoardTask,
  MemberItem,
  ProjectDetail,
  UserSummary,
  WorkspaceUserOption,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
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
import {
  BoardFilters,
  type BoardFilterState,
} from "@/components/kanban/BoardFilters";
import { CreateTaskModal } from "@/components/kanban/CreateTaskModal";
import { TaskDetailSheet } from "@/components/kanban/TaskDetailSheet";
import {
  IssueTypeIcon,
  PriorityBadge,
  StatusBadge,
} from "@/components/shared/issue-badges";
import { useTodayMs } from "@/hooks/use-today-ms";

type SortKey =
  | "issueNumber"
  | "title"
  | "status"
  | "priority"
  | "dueDate"
  | "assignee";

const DEFAULT_FILTERS: BoardFilterState = {
  search: "",
  priority: "ALL",
  type: "ALL",
  assigneeId: "ALL",
};

export function IssuesListView({
  project,
  initialTasks,
  members,
  workspaceUsers = [],
  currentUser,
}: {
  project: ProjectDetail;
  initialTasks: BoardTask[];
  members: MemberItem[];
  workspaceUsers?: WorkspaceUserOption[];
  currentUser: UserSummary;
}) {
  const [tasks, setTasks] = React.useState<BoardTask[]>(initialTasks);
  const [prevInitialTasks, setPrevInitialTasks] = React.useState(initialTasks);
  if (prevInitialTasks !== initialTasks) {
    setPrevInitialTasks(initialTasks);
    setTasks(initialTasks);
  }
  const [filters, setFilters] = React.useState<BoardFilterState>(DEFAULT_FILTERS);
  const [sortKey, setSortKey] = React.useState<SortKey>("issueNumber");
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("asc");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<BoardTask | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const todayMs = useTodayMs();

  const canMutate = project.currentRole !== "VIEWER";
  const canDelete =
    project.currentRole === "ADMIN" ||
    project.currentRole === "PROJECT_MANAGER";

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.priority !== "ALL" ||
    filters.type !== "ALL" ||
    filters.assigneeId !== "ALL";

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const visibleTasks = React.useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const filtered = tasks.filter((t) => {
      if (query) {
        const keyStr = `${project.key}-${t.issueNumber}`.toLowerCase();
        if (!t.title.toLowerCase().includes(query) && !keyStr.includes(query)) {
          return false;
        }
      }
      if (filters.priority !== "ALL" && t.priority !== filters.priority) return false;
      if (filters.type !== "ALL" && t.type !== filters.type) return false;
      if (filters.assigneeId === "UNASSIGNED" && t.assigneeId !== null) return false;
      if (
        filters.assigneeId !== "ALL" &&
        filters.assigneeId !== "UNASSIGNED" &&
        t.assigneeId !== filters.assigneeId
      ) {
        return false;
      }
      return true;
    });

    const mult = sortDir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case "issueNumber":
          return (a.issueNumber - b.issueNumber) * mult;
        case "title":
          return a.title.localeCompare(b.title) * mult;
        case "status":
          return a.status.localeCompare(b.status) * mult;
        case "priority":
          return (
            (PRIORITY_MAP[a.priority].rank - PRIORITY_MAP[b.priority].rank) *
            mult
          );
        case "dueDate": {
          const aTime = a.dueDate
            ? new Date(a.dueDate).getTime()
            : Number.MAX_SAFE_INTEGER;
          const bTime = b.dueDate
            ? new Date(b.dueDate).getTime()
            : Number.MAX_SAFE_INTEGER;
          return (aTime - bTime) * mult;
        }
        case "assignee": {
          const aName = a.assignee?.name ?? "zzz";
          const bName = b.assignee?.name ?? "zzz";
          return aName.localeCompare(bName) * mult;
        }
        default:
          return 0;
      }
    });
  }, [tasks, filters, sortKey, sortDir, project.key]);

  const selectedTask = React.useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteTask(project.id, deleteTarget.id);
    setDeleting(false);

    if (!res.success) {
      toast.error(res.error);
      return;
    }

    toast.success(`Deleted ${project.key}-${deleteTarget.issueNumber}`);
    setTasks((prev) => prev.filter((t) => t.id !== deleteTarget.id));
    if (selectedTaskId === deleteTarget.id) {
      setSelectedTaskId(null);
    }
    setDeleteTarget(null);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <ProjectHeader
        project={project}
        actions={
          canMutate ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" />
              Create Issue
            </Button>
          ) : null
        }
      />

      <div className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <BoardFilters
            filters={filters}
            members={members}
            onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
            onClear={() => setFilters(DEFAULT_FILTERS)}
            hasActiveFilters={hasActiveFilters}
          />
          <Button
            type="button"
            variant={filters.assigneeId === currentUser.id ? "default" : "outline"}
            size="sm"
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                assigneeId:
                  prev.assigneeId === currentUser.id ? "ALL" : currentUser.id,
              }))
            }
          >
            <UserCheck className="size-3.5" />
            My Issues
          </Button>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[120px]">
                  <button
                    type="button"
                    onClick={() => toggleSort("issueNumber")}
                    className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                  >
                    Key <ArrowUpDown className="size-3" />
                  </button>
                </TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort("title")}
                    className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                  >
                    Summary <ArrowUpDown className="size-3" />
                  </button>
                </TableHead>
                <TableHead className="w-[140px]">
                  <button
                    type="button"
                    onClick={() => toggleSort("status")}
                    className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                  >
                    Status <ArrowUpDown className="size-3" />
                  </button>
                </TableHead>
                <TableHead className="w-[120px]">
                  <button
                    type="button"
                    onClick={() => toggleSort("priority")}
                    className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                  >
                    Priority <ArrowUpDown className="size-3" />
                  </button>
                </TableHead>
                <TableHead className="w-[180px]">
                  <button
                    type="button"
                    onClick={() => toggleSort("assignee")}
                    className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                  >
                    Assignee <ArrowUpDown className="size-3" />
                  </button>
                </TableHead>
                <TableHead className="w-[130px]">
                  <button
                    type="button"
                    onClick={() => toggleSort("dueDate")}
                    className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                  >
                    Due Date <ArrowUpDown className="size-3" />
                  </button>
                </TableHead>
                <TableHead className="w-[80px] text-right">Notes</TableHead>
                {canDelete && (
                  <TableHead className="w-[100px] text-right">Actions</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleTasks.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={canDelete ? 8 : 7}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    {tasks.length === 0
                      ? "No issues yet. Create your first issue to get started."
                      : "No issues match the current filters."}
                  </TableCell>
                </TableRow>
              ) : (
                visibleTasks.map((task) => {
                  const isOverdue =
                    todayMs !== null &&
                    task.dueDate !== null &&
                    task.status !== "DONE" &&
                    new Date(task.dueDate).getTime() < todayMs;

                  return (
                    <TableRow
                      key={task.id}
                      onClick={() => setSelectedTaskId(task.id)}
                      className="cursor-pointer hover:bg-muted/50"
                    >
                      <TableCell className="font-mono text-xs font-medium text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <IssueTypeIcon type={task.type} />
                          {project.key}-{task.issueNumber}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-md truncate font-medium">
                        {task.title}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={task.status} />
                      </TableCell>
                      <TableCell>
                        <PriorityBadge priority={task.priority} />
                      </TableCell>
                      <TableCell>
                        {task.assignee ? (
                          <div className="flex items-center gap-2">
                            <Avatar size="sm">
                              {task.assignee.image && (
                                <AvatarImage
                                  src={task.assignee.image}
                                  alt={task.assignee.name}
                                />
                              )}
                              <AvatarFallback className="text-[10px]">
                                {getInitials(
                                  task.assignee.name,
                                  task.assignee.email
                                )}
                              </AvatarFallback>
                            </Avatar>
                            <span className="truncate text-xs">
                              {task.assignee.name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Unassigned
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {task.dueDate ? (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium",
                              isOverdue
                                ? "bg-red-500/15 text-red-600 dark:text-red-400"
                                : "text-muted-foreground"
                            )}
                          >
                            <Calendar className="size-3" />
                            {format(new Date(task.dueDate), "MMM d, yyyy")}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <MessageSquare className="size-3.5" />
                          {task.commentCount}
                        </span>
                      </TableCell>
                      {canDelete && (
                        <TableCell
                          className="text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            className="text-destructive/85 hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setDeleteTarget(task)}
                          >
                            <Trash2 className="size-3.5" />
                            Delete
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <CreateTaskModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        projectId={project.id}
        projectKey={project.key}
        members={members}
        workspaceUsers={workspaceUsers}
        canAssignAllUsers={canDelete}
        onCreated={(newTask) => setTasks((prev) => [...prev, newTask])}
      />

      <TaskDetailSheet
        task={selectedTask}
        projectId={project.id}
        projectKey={project.key}
        members={members}
        workspaceUsers={workspaceUsers}
        currentUser={currentUser}
        currentRole={project.currentRole}
        onClose={() => setSelectedTaskId(null)}
        onUpdated={(updated) =>
          setTasks((prev) =>
            prev.map((t) => (t.id === updated.id ? updated : t))
          )
        }
        onDeleted={(id) =>
          setTasks((prev) => prev.filter((t) => t.id !== id))
        }
        onCommentCountChange={(id, count) =>
          setTasks((prev) =>
            prev.map((t) => (t.id === id ? { ...t, commentCount: count } : t))
          )
        }
      />

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {project.key}-{deleteTarget?.issueNumber}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes &ldquo;{deleteTarget?.title}&rdquo; and all of its comments.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleting}
            >
              {deleting && <Loader2 className="size-4 animate-spin" />}
              Delete Issue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
