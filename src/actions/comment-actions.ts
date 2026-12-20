"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getErrorMessage, requireProjectAccess } from "@/lib/permissions";
import type { ActionResult, TaskCommentItem } from "@/lib/types";
import { createCommentSchema, getFirstZodError } from "@/lib/validators";

export async function getTaskComments(
  projectId: string,
  taskId: string
): Promise<ActionResult<TaskCommentItem[]>> {
  try {
    await requireProjectAccess(projectId);

    const task = await prisma.task.findFirst({
      where: { id: taskId, projectId },
      select: { id: true },
    });

    if (!task) {
      return { success: false, error: "Task not found in this project." };
    }

    const comments = await prisma.comment.findMany({
      where: { taskId },
      orderBy: { createdAt: "asc" },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            designation: true,
          },
        },
      },
    });

    return {
      success: true,
      data: comments.map((c) => ({
        id: c.id,
        content: c.content,
        createdAt: c.createdAt.toISOString(),
        authorId: c.authorId,
        author: c.author,
      })),
    };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}

export async function createComment(
  input: unknown
): Promise<ActionResult<TaskCommentItem>> {
  try {
    const parsed = createCommentSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: getFirstZodError(parsed.error) };
    }

    const { projectId, taskId, content } = parsed.data;
    const { session } = await requireProjectAccess(projectId);

    const task = await prisma.task.findFirst({
      where: { id: taskId, projectId },
      select: { id: true },
    });

    if (!task) {
      return { success: false, error: "Task not found in this project." };
    }

    const comment = await prisma.comment.create({
      data: {
        taskId,
        authorId: session.user.id,
        content,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            designation: true,
          },
        },
      },
    });

    revalidatePath(`/projects/${projectId}`);
    return {
      success: true,
      data: {
        id: comment.id,
        content: comment.content,
        createdAt: comment.createdAt.toISOString(),
        authorId: comment.authorId,
        author: comment.author,
      },
    };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}

export async function deleteComment(
  projectId: string,
  commentId: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const { session } = await requireProjectAccess(projectId);

    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      include: {
        task: { select: { projectId: true } },
      },
    });

    if (!comment || comment.task.projectId !== projectId) {
      return { success: false, error: "Comment not found in this project." };
    }

    if (comment.authorId !== session.user.id) {
      return {
        success: false,
        error: "You can only delete your own comments.",
      };
    }

    await prisma.comment.delete({ where: { id: commentId } });
    revalidatePath(`/projects/${projectId}`);

    return { success: true, data: { id: commentId } };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}
