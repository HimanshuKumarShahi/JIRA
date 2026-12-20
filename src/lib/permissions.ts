import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTodayDateKey } from "@/lib/presence";
import type { Designation, ProjectRole, SystemRole } from "@/generated/prisma/enums";

export class AuthError extends Error {
  status: 401 | 403 | 404;

  constructor(message: string, status: 401 | 403 | 404) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

export interface VerifiedSession {
  sessionId: string;
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    emailVerified: boolean;
    designation: Designation;
    systemRole: SystemRole;
    workedSecondsToday: number;
    totalWorkedSeconds: number;
  };
}

export async function getOptionalSession(): Promise<VerifiedSession | null> {
  const result = await auth.api.getSession({
    headers: await headers(),
  });

  if (!result?.user || !result?.session) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: result.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      emailVerified: true,
      designation: true,
      systemRole: true,
      workDayDate: true,
      workedSecondsToday: true,
      totalWorkedSeconds: true,
    },
  });

  if (!user) return null;

  const todayKey = getTodayDateKey();

  return {
    sessionId: result.session.id,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      emailVerified: user.emailVerified,
      designation: user.designation,
      systemRole: user.systemRole,
      workedSecondsToday:
        user.workDayDate === todayKey ? user.workedSecondsToday : 0,
      totalWorkedSeconds: user.totalWorkedSeconds,
    },
  };
}

export async function requireSession(): Promise<VerifiedSession> {
  const session = await getOptionalSession();
  if (!session) {
    throw new AuthError("Unauthorized. Please sign in to continue.", 401);
  }
  return session;
}

export async function requirePageSession(): Promise<VerifiedSession> {
  const session = await getOptionalSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function requireProjectAccess(
  projectId: string,
  allowedRoles?: ProjectRole[]
) {
  const session = await requireSession();

  const membership = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId: session.user.id,
      },
    },
    include: {
      project: {
        select: {
          id: true,
          name: true,
          key: true,
          description: true,
          ownerId: true,
          issueCounter: true,
        },
      },
    },
  });

  if (!membership) {
    if (session.user.systemRole === "SUPER_ADMIN") {
      const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: {
          id: true,
          name: true,
          key: true,
          description: true,
          ownerId: true,
          issueCounter: true,
        },
      });
      if (!project) {
        throw new AuthError("Project not found.", 404);
      }
      return {
        session,
        membership: null,
        project,
        role: "ADMIN" as ProjectRole,
      };
    }
    throw new AuthError("Forbidden: you do not have access to this project.", 403);
  }

  const effectiveRole: ProjectRole =
    session.user.systemRole === "SUPER_ADMIN" ? "ADMIN" : membership.role;

  if (allowedRoles && !allowedRoles.includes(effectiveRole)) {
    throw new AuthError(
      "Forbidden: your project role does not permit this action.",
      403
    );
  }

  return {
    session,
    membership,
    project: membership.project,
    role: effectiveRole,
  };
}

export async function requireLeadOrAdmin() {
  const session = await requireSession();
  if (session.user.systemRole === "SUPER_ADMIN") {
    return { session, isSuperAdmin: true };
  }
  const leadMembership = await prisma.projectMember.findFirst({
    where: {
      userId: session.user.id,
      role: { in: ["ADMIN", "PROJECT_MANAGER"] },
    },
    select: { id: true },
  });
  if (!leadMembership) {
    throw new AuthError(
      "Forbidden: only Admins and Project Managers can access the team directory.",
      403
    );
  }
  return { session, isSuperAdmin: false };
}

export function canEditTask(
  role: ProjectRole,
  userId: string,
  assigneeId: string | null
): boolean {
  if (role === "ADMIN" || role === "PROJECT_MANAGER") return true;
  if (role === "DEVELOPER") {
    return assigneeId === userId || assigneeId === null;
  }
  return false;
}

export function canCreateOrMoveTasks(role: ProjectRole): boolean {
  return role === "ADMIN" || role === "PROJECT_MANAGER" || role === "DEVELOPER";
}

export function canDeleteTasks(role: ProjectRole): boolean {
  return role === "ADMIN" || role === "PROJECT_MANAGER";
}

export function canManageMembers(role: ProjectRole): boolean {
  return role === "ADMIN" || role === "PROJECT_MANAGER";
}

export function canManageRolesAndSettings(role: ProjectRole): boolean {
  return role === "ADMIN";
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof AuthError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "An unexpected error occurred.";
}
