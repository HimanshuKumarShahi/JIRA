"use server";

import { prisma } from "@/lib/prisma";
import { Status, Priority, IssueType } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";

export async function getProjectWithTasks(projectId: string) {
  return prisma.project.findUnique({
    where: { id: projectId },
    include: {
      tasks: {
        orderBy: { position: "asc" },
        include: { assignee: true },
      },
    },
  });
}

export async function createTask(data: {
  title: string;
  description?: string;
  projectId: string;
  status?: Status;
  priority?: Priority;
  type?: IssueType;
  assigneeId?: string;
}) {
  const count = await prisma.task.count({
    where: { projectId: data.projectId, status: data.status ?? "TODO" },
  });

  const task = await prisma.task.create({
    data: {
      title: data.title,
      description: data.description,
      projectId: data.projectId,
      status: data.status ?? "TODO",
      priority: data.priority ?? "MEDIUM",
      type: data.type ?? "TASK",
      assigneeId: data.assigneeId,
      position: count,
    },
  });
  revalidatePath(`/projects/${data.projectId}`);
  return task;
}

export async function updateTaskPosition(
  taskId: string,
  newStatus: Status,
  newPosition: number,
  projectId: string,
) {
  await prisma.task.update({
    where: { id: taskId },
    data: {
      status: newStatus,
      position: newPosition,
    },
  });

  revalidatePath(`/projects/${projectId}`);
}
