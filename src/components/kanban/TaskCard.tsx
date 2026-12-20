"use client";

import * as React from "react";
import { Draggable } from "@hello-pangea/dnd";
import { format } from "date-fns";
import {
  Calendar,
  ExternalLink,
  MessageSquare,
  MoreHorizontal,
  Trash2,
} from "lucide-react";
import { getInitials } from "@/lib/constants";
import type { BoardTask } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  IssueTypeIcon,
  PriorityBadge,
} from "@/components/shared/issue-badges";

export function TaskCard({
  task,
  projectKey,
  index,
  isDragDisabled,
  canDelete,
  todayMs,
  onSelect,
  onRequestDelete,
}: {
  task: BoardTask;
  projectKey: string;
  index: number;
  isDragDisabled: boolean;
  canDelete: boolean;
  todayMs: number | null;
  onSelect: (task: BoardTask) => void;
  onRequestDelete?: (task: BoardTask) => void;
}) {
  const isOverdue =
    todayMs !== null &&
    task.dueDate !== null &&
    task.status !== "DONE" &&
    new Date(task.dueDate).getTime() < todayMs;

  return (
    <Draggable
      draggableId={task.id}
      index={index}
      isDragDisabled={isDragDisabled}
    >
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          role="button"
          tabIndex={0}
          onClick={() => onSelect(task)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect(task);
            }
          }}
          className={cn(
            "group rounded-lg border border-border bg-card p-3 text-left transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40",
            isDragDisabled
              ? "cursor-pointer hover:border-foreground/25"
              : "cursor-grab hover:border-primary/50 active:cursor-grabbing",
            snapshot.isDragging &&
              "border-primary/70 shadow-lg ring-2 ring-primary/20"
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium text-muted-foreground">
              <IssueTypeIcon type={task.type} />
              <span>
                {projectKey}-{task.issueNumber}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <PriorityBadge priority={task.priority} />
              {canDelete && onRequestDelete && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="inline-flex size-5 items-center justify-center rounded text-muted-foreground opacity-75 transition hover:bg-muted hover:text-foreground group-hover:opacity-100"
                    aria-label={`Actions for ${projectKey}-${task.issueNumber}`}
                  >
                    <MoreHorizontal className="size-3.5" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <DropdownMenuItem onClick={() => onSelect(task)}>
                      <ExternalLink className="size-3.5" />
                      Open details
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onRequestDelete(task)}
                    >
                      <Trash2 className="size-3.5" />
                      Delete issue
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>

          <p className="mt-2 line-clamp-2 text-sm font-medium leading-snug text-foreground">
            {task.title}
          </p>

          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
              {task.dueDate && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium",
                    isOverdue
                      ? "bg-red-500/15 text-red-600 dark:text-red-400"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <Calendar className="size-3" />
                  {format(new Date(task.dueDate), "MMM d")}
                </span>
              )}
              {task.commentCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-muted-foreground">
                  <MessageSquare className="size-3" />
                  {task.commentCount}
                </span>
              )}
            </div>

            {task.assignee ? (
              <Avatar size="sm" title={task.assignee.name}>
                {task.assignee.image && (
                  <AvatarImage
                    src={task.assignee.image}
                    alt={task.assignee.name}
                  />
                )}
                <AvatarFallback className="text-[10px]">
                  {getInitials(task.assignee.name, task.assignee.email)}
                </AvatarFallback>
              </Avatar>
            ) : (
              <span className="inline-flex size-6 items-center justify-center rounded-full border border-dashed border-border text-[10px] text-muted-foreground">
                —
              </span>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
}
