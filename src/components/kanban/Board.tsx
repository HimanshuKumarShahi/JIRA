"use client";

import { useState } from "react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { Status, Priority, IssueType } from "@/generated/prisma/client";
import { updateTaskPosition } from "@/app/actions/task-actions";

type TaskWithAssignee = {
  id: string;
  title: string;
  status: Status;
  priority: Priority;
  type: IssueType;
  position: number;
  assignee: { name: string | null } | null;
};

const COLUMNS: { id: Status; title: string }[] = [
  { id: "TODO", title: "To Do" },
  { id: "IN_PROGRESS", title: "In Progress" },
  { id: "IN_REVIEW", title: "In Review" },
  { id: "DONE", title: "Done" },
];

export default function Board({
  projectId,
  initialTasks,
}: {
  projectId: string;
  initialTasks: TaskWithAssignee[];
}) {
  const [tasks, setTasks] = useState(initialTasks);

  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const newStatus = destination.droppableId as Status;

    // Optimistic UI update
    setTasks((prev) =>
      prev.map((t) =>
        t.id === draggableId
          ? { ...t, status: newStatus, position: destination.index }
          : t
      )
    );

    // Save to PostgreSQL
    await updateTaskPosition(draggableId, newStatus, destination.index, projectId);
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {COLUMNS.map((col) => {
          const colTasks = tasks
            .filter((t) => t.status === col.id)
            .sort((a, b) => a.position - b.position);

          return (
            <div key={col.id} className="bg-muted/50 rounded-lg p-3 min-h-[500px]">
              <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                  {col.title}
                </h2>
                <span className="text-xs bg-background px-2 py-0.5 rounded-full border">
                  {colTasks.length}
                </span>
              </div>

              <Droppable droppableId={col.id}>
                {(provided) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className="space-y-2 min-h-[420px]"
                  >
                    {colTasks.map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(provided) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className="bg-card border rounded-md p-3 shadow-sm hover:border-primary/50 transition-colors"
                          >
                            <p className="font-medium text-sm">{task.title}</p>
                            <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                              <span className="px-1.5 py-0.5 rounded bg-secondary">
                                {task.type}
                              </span>
                              <span className="font-medium">{task.priority}</span>
                            </div>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
}
