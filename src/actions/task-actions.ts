"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  canEditTask,
  getErrorMessage,
  requireProjectAccess,
} from "@/lib/permissions";
import type { ActionResult, BoardTask } from "@/lib/types";
import {
  createTaskSchema,
  getFirstZodError,
  reorderTasksSchema,
  updateTaskSchema,
} from "@/lib/validators";

function parseDueDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

export async function createTask(
  input: unknown
): Promise<ActionResult<BoardTask>> {
  try {
    const parsed = createTaskSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: getFirstZodError(parsed.error) };
    }

    const { projectId, title, description, type, status, priority, assigneeId, dueDate } =
      parsed.data;

    const { role } = await requireProjectAccess(projectId, [
      "ADMIN",
      "PROJECT_MANAGER",
      "DEVELOPER",
    ]);

    const normalizedAssignee = assigneeId ? assigneeId : null;
    let shouldAddMember = false;
    if (normalizedAssignee) {
      const assigneeMember = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId,
            userId: normalizedAssignee,
          },
        },
        select: { id: true },
      });
      if (!assigneeMember) {
        if (role === "ADMIN" || role === "PROJECT_MANAGER") {
          const targetUser = await prisma.user.findUnique({
            where: { id: normalizedAssignee },
            select: { id: true },
          });
          if (!targetUser) {
            return {
              success: false,
              error: "Selected user does not exist.",
            };
          }
          shouldAddMember = true;
        } else {
          return {
            success: false,
            error: "Selected assignee is not a member of this project.",
          };
        }
      }
    }

    const created = await prisma.$transaction(async (tx) => {
      if (shouldAddMember && normalizedAssignee) {
        await tx.projectMember.upsert({
          where: {
            projectId_userId: {
              projectId,
              userId: normalizedAssignee,
            },
          },
          update: {},
          create: {
            projectId,
            userId: normalizedAssignee,
            role: "DEVELOPER",
          },
        });
      }

      const updatedProject = await tx.project.update({
        where: { id: projectId },
        data: { issueCounter: { increment: 1 } },
        select: { issueCounter: true },
      });

      const position = await tx.task.count({
        where: { projectId, status },
      });

      return tx.task.create({
        data: {
          projectId,
          issueNumber: updatedProject.issueCounter,
          title,
          description: description || null,
          type,
          status,
          priority,
          position,
          assigneeId: normalizedAssignee,
          dueDate: parseDueDate(dueDate),
        },
        include: {
          assignee: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              designation: true,
            },
          },
          _count: { select: { comments: true } },
        },
      });
    });

    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/projects/${projectId}/list`);
    if (shouldAddMember) {
      revalidatePath(`/projects/${projectId}/members`);
      revalidatePath("/team");
    }
    revalidatePath("/projects");

    return {
      success: true,
      data: {
        id: created.id,
        issueNumber: created.issueNumber,
        title: created.title,
        description: created.description,
        type: created.type,
        status: created.status,
        priority: created.priority,
        position: created.position,
        dueDate: created.dueDate ? created.dueDate.toISOString() : null,
        projectId: created.projectId,
        assigneeId: created.assigneeId,
        assignee: created.assignee,
        commentCount: created._count.comments,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      },
    };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}

export async function updateTask(
  input: unknown
): Promise<ActionResult<BoardTask>> {
  try {
    const parsed = updateTaskSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: getFirstZodError(parsed.error) };
    }

    const { projectId, taskId, title, description, type, status, priority, assigneeId, dueDate } =
      parsed.data;

    const { session, role } = await requireProjectAccess(projectId, [
      "ADMIN",
      "PROJECT_MANAGER",
      "DEVELOPER",
    ]);

    const existing = await prisma.task.findFirst({
      where: { id: taskId, projectId },
      select: { id: true, status: true, assigneeId: true },
    });

    if (!existing) {
      return { success: false, error: "Task not found in this project." };
    }

    const isMetadataEdit =
      title !== undefined ||
      description !== undefined ||
      type !== undefined ||
      priority !== undefined ||
      assigneeId !== undefined ||
      dueDate !== undefined;

    if (isMetadataEdit && !canEditTask(role, session.user.id, existing.assigneeId)) {
      return {
        success: false,
        error: "Developers can only edit tasks assigned to them or unassigned tasks.",
      };
    }

    let nextAssigneeId: string | null | undefined = undefined;
    let shouldAddMember = false;
    if (assigneeId !== undefined) {
      nextAssigneeId = assigneeId ? assigneeId : null;
      if (nextAssigneeId) {
        const assigneeMember = await prisma.projectMember.findUnique({
          where: {
            projectId_userId: {
              projectId,
              userId: nextAssigneeId,
            },
          },
          select: { id: true },
        });
        if (!assigneeMember) {
          if (role === "ADMIN" || role === "PROJECT_MANAGER") {
            const targetUser = await prisma.user.findUnique({
              where: { id: nextAssigneeId },
              select: { id: true },
            });
            if (!targetUser) {
              return {
                success: false,
                error: "Selected user does not exist.",
              };
            }
            shouldAddMember = true;
          } else {
            return {
              success: false,
              error: "Selected assignee is not a member of this project.",
            };
          }
        }
      }
    }

    const nextPosition =
      status && status !== existing.status
        ? await prisma.task.count({ where: { projectId, status } })
        : undefined;

    const updated = await prisma.$transaction(async (tx) => {
      if (shouldAddMember && nextAssigneeId) {
        await tx.projectMember.upsert({
          where: {
            projectId_userId: {
              projectId,
              userId: nextAssigneeId,
            },
          },
          update: {},
          create: {
            projectId,
            userId: nextAssigneeId,
            role: "DEVELOPER",
          },
        });
      }

      return tx.task.update({
        where: { id: taskId },
        data: {
          ...(title !== undefined ? { title } : {}),
          ...(description !== undefined ? { description: description || null } : {}),
          ...(type !== undefined ? { type } : {}),
          ...(status !== undefined ? { status } : {}),
          ...(nextPosition !== undefined ? { position: nextPosition } : {}),
          ...(priority !== undefined ? { priority } : {}),
          ...(nextAssigneeId !== undefined ? { assigneeId: nextAssigneeId } : {}),
          ...(dueDate !== undefined ? { dueDate: parseDueDate(dueDate) } : {}),
        },
        include: {
          assignee: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              designation: true,
            },
          },
          _count: { select: { comments: true } },
        },
      });
    });

    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/projects/${projectId}/list`);
    if (shouldAddMember) {
      revalidatePath(`/projects/${projectId}/members`);
      revalidatePath("/team");
    }
    revalidatePath("/projects");

    return {
      success: true,
      data: {
        id: updated.id,
        issueNumber: updated.issueNumber,
        title: updated.title,
        description: updated.description,
        type: updated.type,
        status: updated.status,
        priority: updated.priority,
        position: updated.position,
        dueDate: updated.dueDate ? updated.dueDate.toISOString() : null,
        projectId: updated.projectId,
        assigneeId: updated.assigneeId,
        assignee: updated.assignee,
        commentCount: updated._count.comments,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}

export async function deleteTask(
  projectId: string,
  taskId: string
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireProjectAccess(projectId, ["ADMIN", "PROJECT_MANAGER"]);

    const existing = await prisma.task.findFirst({
      where: { id: taskId, projectId },
      select: { id: true, status: true },
    });

    if (!existing) {
      return { success: false, error: "Task not found in this project." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.task.delete({ where: { id: taskId } });

      const remaining = await tx.task.findMany({
        where: { projectId, status: existing.status },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        select: { id: true },
      });

      await Promise.all(
        remaining.map((t, index) =>
          tx.task.update({
            where: { id: t.id },
            data: { position: index },
          })
        )
      );
    });

    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/projects/${projectId}/list`);
    revalidatePath("/projects");

    return { success: true, data: { id: taskId } };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}

export async function reorderTasks(
  input: unknown
): Promise<ActionResult> {
  try {
    const parsed = reorderTasksSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: getFirstZodError(parsed.error) };
    }

    const { projectId, updates } = parsed.data;
    await requireProjectAccess(projectId, [
      "ADMIN",
      "PROJECT_MANAGER",
      "DEVELOPER",
    ]);

    const taskIds = updates.map((u) => u.id);
    const matchingCount = await prisma.task.count({
      where: {
        id: { in: taskIds },
        projectId,
      },
    });

    if (matchingCount !== taskIds.length) {
      return {
        success: false,
        error: "One or more tasks do not belong to this project.",
      };
    }

    await prisma.$transaction(
      updates.map((item) =>
        prisma.task.update({
          where: { id: item.id },
          data: {
            status: item.status,
            position: item.position,
          },
        })
      )
    );

    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/projects/${projectId}/list`);
    revalidatePath("/projects");

    return { success: true, data: undefined };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}
