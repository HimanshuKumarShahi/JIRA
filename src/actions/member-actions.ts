"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  getErrorMessage,
  requireProjectAccess,
  requireSession,
} from "@/lib/permissions";
import type { ActionResult, MemberItem } from "@/lib/types";
import {
  getFirstZodError,
  inviteMemberSchema,
  quickAddMemberSchema,
  removeMemberSchema,
  updateMemberRoleSchema,
  updateSystemRoleSchema,
} from "@/lib/validators";

export async function inviteMember(
  input: unknown
): Promise<ActionResult<MemberItem>> {
  try {
    const parsed = inviteMemberSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: getFirstZodError(parsed.error) };
    }

    const { projectId, email, role } = parsed.data;
    const { role: callerRole } = await requireProjectAccess(projectId, [
      "ADMIN",
      "PROJECT_MANAGER",
    ]);

    if (callerRole === "PROJECT_MANAGER" && role === "ADMIN") {
      return {
        success: false,
        error: "Only project admins can invite another user as Admin.",
      };
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        designation: true,
      },
    });

    if (!user) {
      return {
        success: false,
        error: `No account found for ${email}. Ask them to sign up first, then invite them again.`,
      };
    }

    const existing = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: user.id,
        },
      },
      select: { id: true, role: true },
    });

    if (existing) {
      return {
        success: false,
        error: `${user.name} is already a member of this project.`,
      };
    }

    const member = await prisma.projectMember.create({
      data: {
        projectId,
        userId: user.id,
        role,
      },
      include: {
        user: {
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

    revalidatePath(`/projects/${projectId}/members`);
    revalidatePath(`/projects/${projectId}`);
    revalidatePath("/projects");

    return {
      success: true,
      data: {
        id: member.id,
        userId: member.userId,
        role: member.role,
        joinedAt: member.joinedAt.toISOString(),
        user: member.user,
      },
    };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}

export async function updateMemberRole(
  input: unknown
): Promise<ActionResult<{ id: string; role: MemberItem["role"] }>> {
  try {
    const parsed = updateMemberRoleSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: getFirstZodError(parsed.error) };
    }

    const { projectId, memberId, role } = parsed.data;
    const { project } = await requireProjectAccess(projectId, ["ADMIN"]);

    const target = await prisma.projectMember.findFirst({
      where: { id: memberId, projectId },
      select: { id: true, userId: true, role: true },
    });

    if (!target) {
      return { success: false, error: "Member not found in this project." };
    }

    if (target.userId === project.ownerId && role !== "ADMIN") {
      return {
        success: false,
        error: "The project owner must remain an Admin.",
      };
    }

    if (target.role === "ADMIN" && role !== "ADMIN") {
      const adminCount = await prisma.projectMember.count({
        where: { projectId, role: "ADMIN" },
      });
      if (adminCount <= 1) {
        return {
          success: false,
          error: "A project must have at least one Admin.",
        };
      }
    }

    const updated = await prisma.projectMember.update({
      where: { id: memberId },
      data: { role },
      select: { id: true, role: true },
    });

    revalidatePath(`/projects/${projectId}/members`);
    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/projects/${projectId}/settings`);

    return { success: true, data: updated };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}

export async function removeMember(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const parsed = removeMemberSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: getFirstZodError(parsed.error) };
    }

    const { projectId, memberId } = parsed.data;
    const { project, role: callerRole } = await requireProjectAccess(
      projectId,
      ["ADMIN", "PROJECT_MANAGER"]
    );

    const target = await prisma.projectMember.findFirst({
      where: { id: memberId, projectId },
      select: { id: true, userId: true, role: true },
    });

    if (!target) {
      return { success: false, error: "Member not found in this project." };
    }

    if (target.userId === project.ownerId) {
      return {
        success: false,
        error: "The project owner cannot be removed from the project.",
      };
    }

    if (callerRole === "PROJECT_MANAGER" && target.role === "ADMIN") {
      return {
        success: false,
        error: "Project Managers cannot remove project Admins.",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.task.updateMany({
        where: { projectId, assigneeId: target.userId },
        data: { assigneeId: null },
      });

      await tx.projectMember.delete({
        where: { id: memberId },
      });
    });

    revalidatePath(`/projects/${projectId}/members`);
    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/projects/${projectId}/list`);
    revalidatePath("/projects");

    return { success: true, data: { id: memberId } };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}

export async function leaveProject(
  projectId: string
): Promise<ActionResult<{ id: string }>> {
  try {
    if (!projectId) {
      return { success: false, error: "Project ID is required." };
    }
    const { session, membership, project } = await requireProjectAccess(projectId);

    if (!membership) {
      return {
        success: false,
        error: "You are viewing this project via Super Admin access and are not an explicit member.",
      };
    }

    if (project.ownerId === session.user.id) {
      return {
        success: false,
        error: "Project owners cannot leave their own project. Delete it in Settings instead.",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.task.updateMany({
        where: { projectId, assigneeId: session.user.id },
        data: { assigneeId: null },
      });

      await tx.projectMember.delete({
        where: { id: membership.id },
      });
    });

    revalidatePath("/projects");
    revalidatePath(`/projects/${projectId}/members`);
    revalidatePath(`/projects/${projectId}`);

    return { success: true, data: { id: projectId } };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}

export async function quickAddMember(
  input: unknown
): Promise<ActionResult<MemberItem>> {
  try {
    const parsed = quickAddMemberSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: getFirstZodError(parsed.error) };
    }

    const { projectId, userId, role } = parsed.data;
    const { role: callerRole } = await requireProjectAccess(projectId, [
      "ADMIN",
      "PROJECT_MANAGER",
    ]);

    if (callerRole === "PROJECT_MANAGER" && role === "ADMIN") {
      return {
        success: false,
        error: "Only project Admins can add a user as Admin.",
      };
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        designation: true,
      },
    });

    if (!user) {
      return { success: false, error: "Selected user does not exist." };
    }

    const existing = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: { projectId, userId },
      },
      select: { id: true },
    });

    if (existing) {
      return {
        success: false,
        error: `${user.name} is already a member of this project.`,
      };
    }

    const member = await prisma.projectMember.create({
      data: { projectId, userId, role },
      include: {
        user: {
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

    revalidatePath(`/projects/${projectId}/members`);
    revalidatePath(`/projects/${projectId}`);
    revalidatePath("/projects");
    revalidatePath("/team");

    return {
      success: true,
      data: {
        id: member.id,
        userId: member.userId,
        role: member.role,
        joinedAt: member.joinedAt.toISOString(),
        user: member.user,
      },
    };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}

export async function updateUserSystemRole(
  input: unknown
): Promise<ActionResult<{ id: string; systemRole: "USER" | "SUPER_ADMIN" }>> {
  try {
    const session = await requireSession();
    if (session.user.systemRole !== "SUPER_ADMIN") {
      return {
        success: false,
        error: "Only platform Super Admins can change global system roles.",
      };
    }

    const parsed = updateSystemRoleSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: getFirstZodError(parsed.error) };
    }

    const { userId, systemRole } = parsed.data;
    if (userId === session.user.id && systemRole !== "SUPER_ADMIN") {
      return {
        success: false,
        error: "You cannot demote your own Super Admin access.",
      };
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { systemRole },
      select: { id: true, systemRole: true },
    });

    revalidatePath("/team");
    revalidatePath("/projects");
    return { success: true, data: updated };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}
