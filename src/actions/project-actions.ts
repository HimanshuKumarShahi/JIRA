"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  getErrorMessage,
  requireProjectAccess,
  requireSession,
} from "@/lib/permissions";
import type { ActionResult } from "@/lib/types";
import {
  createProjectSchema,
  getFirstZodError,
  updateProjectSchema,
} from "@/lib/validators";

export async function createProject(
  input: unknown
): Promise<ActionResult<{ id: string; key: string }>> {
  try {
    const session = await requireSession();
    const parsed = createProjectSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: getFirstZodError(parsed.error) };
    }

    const { name, key, description } = parsed.data;

    const project = await prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          name,
          key,
          description: description || null,
          ownerId: session.user.id,
        },
        select: { id: true, key: true },
      });

      await tx.projectMember.create({
        data: {
          projectId: created.id,
          userId: session.user.id,
          role: "ADMIN",
        },
      });

      return created;
    });

    revalidatePath("/projects");
    return { success: true, data: project };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        error: "That project key is already taken. Choose another 2–6 character key.",
      };
    }
    return { success: false, error: getErrorMessage(error) };
  }
}

export async function updateProject(
  input: unknown
): Promise<ActionResult<{ id: string; name: string; key: string; description: string | null }>> {
  try {
    const parsed = updateProjectSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: getFirstZodError(parsed.error) };
    }

    const { projectId, name, key, description } = parsed.data;
    await requireProjectAccess(projectId, ["ADMIN"]);

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: {
        name,
        key,
        description: description || null,
      },
      select: { id: true, name: true, key: true, description: true },
    });

    revalidatePath("/projects");
    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/projects/${projectId}/list`);
    revalidatePath(`/projects/${projectId}/members`);
    revalidatePath(`/projects/${projectId}/settings`);
    return { success: true, data: updated };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        error: "That project key is already in use by another project.",
      };
    }
    return { success: false, error: getErrorMessage(error) };
  }
}

export async function deleteProject(
  projectId: string
): Promise<ActionResult<{ id: string }>> {
  try {
    if (!projectId) {
      return { success: false, error: "Project ID is required." };
    }
    await requireProjectAccess(projectId, ["ADMIN"]);

    await prisma.project.delete({ where: { id: projectId } });

    revalidatePath("/projects");
    return { success: true, data: { id: projectId } };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}
