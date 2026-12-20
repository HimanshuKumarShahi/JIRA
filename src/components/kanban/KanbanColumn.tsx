"use client";

import { Droppable } from "@hello-pangea/dnd";
import { Plus } from "lucide-react";
import type { Status } from "@/generated/prisma/enums";
import { STATUS_MAP } from "@/lib/constants";
import type { BoardTask } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { TaskCard } from "@/components/kanban/TaskCard";

const TOP_ACCENT: Record<Status, string> = {
  TODO: "border-t-slate-400 dark:border-t-slate-500",
  IN_PROGRESS: "border-t-blue-500",
  IN_REVIEW: "border-t-amber-500",
  DONE: "border-t-emerald-500",
};

export function KanbanColumn({
  status,
  projectKey,
  tasks,
  canCreate,
  canDelete,
  isDragDisabled,
  todayMs,
  onQuickAdd,
  onSelectTask,
  onRequestDeleteTask,
}: {
  status: Status;
  projectKey: string;
  tasks: BoardTask[];
  canCreate: boolean;
  canDelete: boolean;
  isDragDisabled: boolean;
  todayMs: number | null;
  onQuickAdd: (status: Status) => void;
  onSelectTask: (task: BoardTask) => void;
  onRequestDeleteTask: (task: BoardTask) => void;
}) {
  const meta = STATUS_MAP[status];

  return (
    <div
      className={cn(
        "flex min-h-[520px] flex-col rounded-xl border border-border/70 border-t-2 bg-muted/40 p-3",
        TOP_ACCENT[status]
      )}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className={cn("size-2 rounded-full", meta.dotClass)} />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
            {meta.label}
          </h2>
          <span className="inline-flex min-w-5 items-center justify-center rounded-full border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            {tasks.length}
          </span>
        </div>

        {canCreate && (
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => onQuickAdd(status)}
            aria-label={`Add issue to ${meta.label}`}
          >
            <Plus className="size-3.5" />
          </Button>
        )}
      </div>

      <Droppable droppableId={status} isDropDisabled={isDragDisabled}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={cn(
              "flex flex-1 flex-col gap-2.5 rounded-lg p-0.5 transition-colors",
              snapshot.isDraggingOver && "bg-primary/5 ring-1 ring-primary/30"
            )}
          >
            {tasks.length === 0 && !snapshot.isDraggingOver && (
              <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border/70 p-4 text-center">
                <p className="text-xs text-muted-foreground">No issues here</p>
                {canCreate && (
                  <button
                    type="button"
                    onClick={() => onQuickAdd(status)}
                    className="mt-1.5 text-xs font-medium text-primary hover:underline"
                  >
                    + Add issue
                  </button>
                )}
              </div>
            )}

            {tasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                projectKey={projectKey}
                index={index}
                isDragDisabled={isDragDisabled}
                canDelete={canDelete}
                todayMs={todayMs}
                onSelect={onSelectTask}
                onRequestDelete={onRequestDeleteTask}
              />
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
}
