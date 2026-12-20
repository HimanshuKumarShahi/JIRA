"use client";

import * as React from "react";
import { DragDropContext, type DropResult } from "@hello-pangea/dnd";
import { Filter, Loader2, Plus, UserCheck } from "lucide-react";
import { toast } from "sonner";
import type { Status } from "@/generated/prisma/enums";
import { deleteTask, reorderTasks } from "@/actions/task-actions";
import { STATUS_OPTIONS } from "@/lib/constants";
import type {
  BoardTask,
  MemberItem,
  ProjectDetail,
  UserSummary,
  WorkspaceUserOption,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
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
import { KanbanColumn } from "@/components/kanban/KanbanColumn";
import { CreateTaskModal } from "@/components/kanban/CreateTaskModal";
import { TaskDetailSheet } from "@/components/kanban/TaskDetailSheet";
import { useTodayMs } from "@/hooks/use-today-ms";

const DEFAULT_FILTERS: BoardFilterState = {
  search: "",
  priority: "ALL",
  type: "ALL",
  assigneeId: "ALL",
};

export function BoardContainer({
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
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createStatus, setCreateStatus] = React.useState<Status>("TODO");
  const [createSession, setCreateSession] = React.useState(0);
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

  const filteredTasks = React.useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (query) {
        const keyString = `${project.key}-${t.issueNumber}`.toLowerCase();
        if (
          !t.title.toLowerCase().includes(query) &&
          !keyString.includes(query)
        ) {
          return false;
        }
      }
      if (filters.priority !== "ALL" && t.priority !== filters.priority) {
        return false;
      }
      if (filters.type !== "ALL" && t.type !== filters.type) {
        return false;
      }
      if (filters.assigneeId === "UNASSIGNED" && t.assigneeId !== null) {
        return false;
      }
      if (
        filters.assigneeId !== "ALL" &&
        filters.assigneeId !== "UNASSIGNED" &&
        t.assigneeId !== filters.assigneeId
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, filters, project.key]);

  const doneCount = React.useMemo(
    () => tasks.filter((t) => t.status === "DONE").length,
    [tasks]
  );
  const donePct =
    tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  const selectedTask = React.useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  const openQuickAdd = (status: Status) => {
    setCreateStatus(status);
    setCreateSession((n) => n + 1);
    setCreateOpen(true);
  };

  const onDragEnd = async (result: DropResult) => {
    if (!canMutate || hasActiveFilters) return;

    const { destination, source, draggableId } = result;
    if (!destination) return;

    const sourceStatus = source.droppableId as Status;
    const destStatus = destination.droppableId as Status;

    if (sourceStatus === destStatus && source.index === destination.index) {
      return;
    }

    const previousSnapshot = tasks;
    const movedTask = tasks.find((t) => t.id === draggableId);
    if (!movedTask) return;

    const sourceCol = tasks
      .filter((t) => t.status === sourceStatus)
      .sort((a, b) => a.position - b.position);

    const destCol =
      sourceStatus === destStatus
        ? sourceCol
        : tasks
            .filter((t) => t.status === destStatus)
            .sort((a, b) => a.position - b.position);

    const nextSource = [...sourceCol];
    const [removed] = nextSource.splice(source.index, 1);
    if (!removed) return;

    let updates: { id: string; status: Status; position: number }[] = [];
    const updatedMap = new Map<string, { status: Status; position: number }>();

    if (sourceStatus === destStatus) {
      nextSource.splice(destination.index, 0, removed);
      updates = nextSource.map((t, idx) => ({
        id: t.id,
        status: sourceStatus,
        position: idx,
      }));
    } else {
      const nextDest = [...destCol];
      nextDest.splice(destination.index, 0, { ...removed, status: destStatus });

      updates = [
        ...nextSource.map((t, idx) => ({
          id: t.id,
          status: sourceStatus,
          position: idx,
        })),
        ...nextDest.map((t, idx) => ({
          id: t.id,
          status: destStatus,
          position: idx,
        })),
      ];
    }

    for (const u of updates) {
      updatedMap.set(u.id, { status: u.status, position: u.position });
    }

    setTasks((prev) =>
      prev.map((t) => {
        const patch = updatedMap.get(t.id);
        return patch ? { ...t, ...patch } : t;
      })
    );

    const res = await reorderTasks({
      projectId: project.id,
      updates,
    });

    if (!res.success) {
      setTasks(previousSnapshot);
      toast.error(res.error);
    }
  };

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

  const handleTaskCreated = (newTask: BoardTask) => {
    setTasks((prev) => [...prev, newTask]);
  };

  const handleTaskUpdated = (updated: BoardTask) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );
  };

  const handleTaskDeleted = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const handleCommentCountChange = (taskId: string, count: number) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, commentCount: count } : t
      )
    );
  };

  const isMyIssuesActive = filters.assigneeId === currentUser.id;

  return (
    <div className="flex min-h-screen flex-col">
      <ProjectHeader
        project={project}
        actions={
          canMutate ? (
            <Button onClick={() => openQuickAdd("TODO")}>
              <Plus className="size-4" />
              Create Issue
            </Button>
          ) : null
        }
      />

      <div className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <BoardFilters
              filters={filters}
              members={members}
              onChange={(patch) =>
                setFilters((prev) => ({ ...prev, ...patch }))
              }
              onClear={() => setFilters(DEFAULT_FILTERS)}
              hasActiveFilters={hasActiveFilters}
            />
            <Button
              type="button"
              variant={isMyIssuesActive ? "default" : "outline"}
              size="sm"
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  assigneeId: isMyIssuesActive ? "ALL" : currentUser.id,
                }))
              }
            >
              <UserCheck className="size-3.5" />
              My Issues
            </Button>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-1.5 text-xs">
            <span className="text-muted-foreground">Sprint progress</span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full bg-emerald-500 transition-all"
                )}
                style={{ width: `${donePct}%` }}
              />
            </div>
            <span className="font-mono font-semibold tabular-nums">
              {doneCount}/{tasks.length}
            </span>
          </div>
        </div>

        {hasActiveFilters && canMutate && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
            <Filter className="size-3.5 shrink-0" />
            <span>
              Filters are active — showing {filteredTasks.length} of{" "}
              {tasks.length} issues. Clear filters to reorder cards by drag &amp; drop.
            </span>
          </div>
        )}

        <DragDropContext onDragEnd={onDragEnd}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {STATUS_OPTIONS.map((col) => {
              const colTasks = filteredTasks
                .filter((t) => t.status === col.value)
                .sort((a, b) => a.position - b.position);

              return (
                <KanbanColumn
                  key={col.value}
                  status={col.value}
                  projectKey={project.key}
                  tasks={colTasks}
                  canCreate={canMutate}
                  canDelete={canDelete}
                  isDragDisabled={!canMutate || hasActiveFilters}
                  todayMs={todayMs}
                  onQuickAdd={openQuickAdd}
                  onSelectTask={(task) => setSelectedTaskId(task.id)}
                  onRequestDeleteTask={(task) => setDeleteTarget(task)}
                />
              );
            })}
          </div>
        </DragDropContext>
      </div>

      <CreateTaskModal
        key={`${createStatus}-${createSession}`}
        open={createOpen}
        onOpenChange={setCreateOpen}
        projectId={project.id}
        projectKey={project.key}
        defaultStatus={createStatus}
        members={members}
        workspaceUsers={workspaceUsers}
        canAssignAllUsers={canDelete}
        onCreated={handleTaskCreated}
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
        onUpdated={handleTaskUpdated}
        onDeleted={handleTaskDeleted}
        onCommentCountChange={handleCommentCountChange}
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
              This permanently removes &ldquo;{deleteTarget?.title}&rdquo; and all of its comments.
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
