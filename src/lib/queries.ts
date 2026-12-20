import { prisma } from "@/lib/prisma";
import {
  requireLeadOrAdmin,
  requirePageSession,
  requireProjectAccess,
} from "@/lib/permissions";
import { getTodayDateKey } from "@/lib/presence";
import type {
  ActiveTicketRef,
  AssignedTicketItem,
  BoardTask,
  DashboardData,
  MemberItem,
  MemberWorkloadStats,
  ProjectCardData,
  ProjectDetail,
  ProjectNavItem,
  TeamDirectoryData,
  UserPresenceSnapshot,
  UserWorkloadItem,
  WorkspaceUserOption,
} from "@/lib/types";
import type { ProjectRole, Status } from "@/generated/prisma/enums";

function toPresenceSnapshot(
  u: {
    isOnline: boolean;
    lastSeenAt: Date | null;
    workDayDate: string | null;
    workedSecondsToday: number;
    totalWorkedSeconds: number;
  },
  todayKey: string
): UserPresenceSnapshot {
  return {
    isOnline: u.isOnline,
    lastSeenAt: u.lastSeenAt ? u.lastSeenAt.toISOString() : null,
    workedSecondsToday: u.workDayDate === todayKey ? u.workedSecondsToday : 0,
    totalWorkedSeconds: u.totalWorkedSeconds,
  };
}

async function getNavProjectsForUser(
  userId: string,
  isSuperAdmin: boolean
): Promise<{ navProjects: ProjectNavItem[]; isLead: boolean }> {
  if (isSuperAdmin) {
    const allProjects = await prisma.project.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        key: true,
        members: {
          where: { userId },
          select: { role: true },
        },
      },
    });

    return {
      isLead: true,
      navProjects: allProjects.map((p) => ({
        id: p.id,
        name: p.name,
        key: p.key,
        role: p.members[0]?.role ?? "ADMIN",
      })),
    };
  }

  const memberships = await prisma.projectMember.findMany({
    where: { userId },
    orderBy: { project: { updatedAt: "desc" } },
    select: {
      role: true,
      project: {
        select: { id: true, name: true, key: true },
      },
    },
  });

  return {
    isLead: memberships.some(
      (m) => m.role === "ADMIN" || m.role === "PROJECT_MANAGER"
    ),
    navProjects: memberships.map((m) => ({
      id: m.project.id,
      name: m.project.name,
      key: m.project.key,
      role: m.role,
    })),
  };
}

export async function getDashboardData(): Promise<DashboardData> {
  const session = await requirePageSession();
  const isSuperAdmin = session.user.systemRole === "SUPER_ADMIN";
  const todayKey = getTodayDateKey();

  const rawProjects = isSuperAdmin
    ? await prisma.project.findMany({
        orderBy: { updatedAt: "desc" },
        include: {
          tasks: {
            select: {
              id: true,
              issueNumber: true,
              title: true,
              status: true,
              priority: true,
              type: true,
              dueDate: true,
              assigneeId: true,
            },
          },
          members: {
            orderBy: { joinedAt: "asc" },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  image: true,
                  designation: true,
                  systemRole: true,
                },
              },
            },
          },
        },
      })
    : await prisma.projectMember
        .findMany({
          where: { userId: session.user.id },
          orderBy: { project: { updatedAt: "desc" } },
          include: {
            project: {
              include: {
                tasks: {
                  select: {
                    id: true,
                    issueNumber: true,
                    title: true,
                    status: true,
                    priority: true,
                    type: true,
                    dueDate: true,
                    assigneeId: true,
                  },
                },
                members: {
                  orderBy: { joinedAt: "asc" },
                  include: {
                    user: {
                      select: {
                        id: true,
                        name: true,
                        email: true,
                        image: true,
                        designation: true,
                        systemRole: true,
                      },
                    },
                  },
                },
              },
            },
          },
        })
        .then((rows) =>
          rows.map((r) => ({ ...r.project, currentUserRole: r.role }))
        );

  const projects: ProjectCardData[] = rawProjects.map((p) => {
    const counts: Record<Status, number> = {
      TODO: 0,
      IN_PROGRESS: 0,
      IN_REVIEW: 0,
      DONE: 0,
    };
    for (const t of p.tasks) {
      counts[t.status] += 1;
    }

    const explicitRole =
      "currentUserRole" in p
        ? (p as { currentUserRole: ProjectRole }).currentUserRole
        : p.members.find((m) => m.userId === session.user.id)?.role ?? "ADMIN";

    return {
      id: p.id,
      name: p.name,
      key: p.key,
      description: p.description,
      role: explicitRole,
      taskCounts: {
        ...counts,
        total: p.tasks.length,
      },
      members: p.members.slice(0, 6).map((pm) => ({
        id: pm.user.id,
        name: pm.user.name,
        email: pm.user.email,
        image: pm.user.image,
        role: pm.role,
      })),
      updatedAt: p.updatedAt.toISOString(),
    };
  });

  const isLead =
    isSuperAdmin ||
    projects.some((p) => p.role === "ADMIN" || p.role === "PROJECT_MANAGER");

  const myTasks: AssignedTicketItem[] = [];
  const statusTotals = {
    TODO: 0,
    IN_PROGRESS: 0,
    IN_REVIEW: 0,
    DONE: 0,
    total: 0,
  };
  const priorityTotals = { URGENT: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };

  const managedProjects = isSuperAdmin
    ? rawProjects
    : rawProjects.filter((p) => {
        const r =
          "currentUserRole" in p
            ? (p as { currentUserRole: ProjectRole }).currentUserRole
            : "VIEWER";
        return r === "ADMIN" || r === "PROJECT_MANAGER";
      });

  for (const proj of rawProjects) {
    for (const t of proj.tasks) {
      if (t.assigneeId === session.user.id) {
        myTasks.push({
          id: t.id,
          issueNumber: t.issueNumber,
          title: t.title,
          status: t.status,
          priority: t.priority,
          type: t.type,
          dueDate: t.dueDate ? t.dueDate.toISOString() : null,
          projectId: proj.id,
          projectKey: proj.key,
          projectName: proj.name,
        });
      }
      if (!isLead && t.assigneeId === session.user.id) {
        statusTotals[t.status] += 1;
        statusTotals.total += 1;
        priorityTotals[t.priority] += 1;
      }
    }
  }

  let workspaceUsers: WorkspaceUserOption[] = [];
  const workloads: UserWorkloadItem[] = [];

  // Only Admin / Project Manager / Super Admin receives presence, lastSeenAt, and working hours
  if (isLead) {
    const rawUsers = await prisma.user.findMany({
      orderBy: [{ name: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        designation: true,
        systemRole: true,
        isOnline: true,
        lastSeenAt: true,
        workDayDate: true,
        workedSecondsToday: true,
        totalWorkedSeconds: true,
      },
    });

    workspaceUsers = rawUsers.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      image: u.image,
      designation: u.designation,
      systemRole: u.systemRole,
    }));

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayMs = todayStart.getTime();

    const workloadMap = new Map<
      string,
      {
        user: WorkspaceUserOption;
        presence: UserPresenceSnapshot;
        counts: UserWorkloadItem["counts"];
        overdueCount: number;
        projectIds: Set<string>;
        activeTickets: ActiveTicketRef[];
      }
    >();

    for (const u of rawUsers) {
      workloadMap.set(u.id, {
        user: {
          id: u.id,
          name: u.name,
          email: u.email,
          image: u.image,
          designation: u.designation,
          systemRole: u.systemRole,
        },
        presence: toPresenceSnapshot(u, todayKey),
        counts: {
          TODO: 0,
          IN_PROGRESS: 0,
          IN_REVIEW: 0,
          DONE: 0,
          total: 0,
          active: 0,
        },
        overdueCount: 0,
        projectIds: new Set<string>(),
        activeTickets: [],
      });
    }

    for (const proj of managedProjects) {
      for (const m of proj.members) {
        const entry = workloadMap.get(m.userId);
        if (entry) {
          entry.projectIds.add(proj.id);
        }
      }

      for (const t of proj.tasks) {
        statusTotals[t.status] += 1;
        statusTotals.total += 1;
        priorityTotals[t.priority] += 1;

        if (!t.assigneeId) continue;
        const entry = workloadMap.get(t.assigneeId);
        if (!entry) continue;

        entry.counts[t.status] += 1;
        entry.counts.total += 1;
        if (t.status !== "DONE") {
          entry.counts.active += 1;
          entry.activeTickets.push({
            id: t.id,
            key: `${proj.key}-${t.issueNumber}`,
            title: t.title,
            status: t.status,
            priority: t.priority,
            projectId: proj.id,
            projectName: proj.name,
          });
          if (t.dueDate && t.dueDate.getTime() < todayMs) {
            entry.overdueCount += 1;
          }
        }
      }
    }

    for (const entry of workloadMap.values()) {
      workloads.push({
        user: entry.user,
        presence: entry.presence,
        counts: entry.counts,
        overdueCount: entry.overdueCount,
        projectCount: entry.projectIds.size,
        activeTickets: entry.activeTickets,
      });
    }

    workloads.sort(
      (a, b) =>
        b.counts.active - a.counts.active ||
        b.counts.total - a.counts.total ||
        a.user.name.localeCompare(b.user.name)
    );
  }

  return {
    session,
    isLead,
    isSuperAdmin,
    projects,
    myTasks,
    statusTotals,
    priorityTotals,
    workloads,
    workspaceUsers,
  };
}

export async function getProjectHeaderData(
  projectId: string,
  allowedRoles?: ProjectRole[]
): Promise<{
  session: Awaited<ReturnType<typeof requireProjectAccess>>["session"];
  project: ProjectDetail;
  navProjects: ProjectNavItem[];
  isLead: boolean;
}> {
  const { session, project, role } = await requireProjectAccess(
    projectId,
    allowedRoles
  );

  const { navProjects, isLead } = await getNavProjectsForUser(
    session.user.id,
    session.user.systemRole === "SUPER_ADMIN"
  );

  return {
    session,
    project: {
      ...project,
      currentRole: role,
    },
    navProjects,
    isLead,
  };
}

export async function getProjectBoardData(projectId: string): Promise<{
  tasks: BoardTask[];
  members: MemberItem[];
  workspaceUsers: WorkspaceUserOption[];
}> {
  const { role } = await requireProjectAccess(projectId);
  const canSeeAllUsers = role === "ADMIN" || role === "PROJECT_MANAGER";

  const [rawTasks, rawMembers, workspaceUsers] = await Promise.all([
    prisma.task.findMany({
      where: { projectId },
      orderBy: [{ status: "asc" }, { position: "asc" }, { createdAt: "asc" }],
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
        _count: {
          select: { comments: true },
        },
      },
    }),
    prisma.projectMember.findMany({
      where: { projectId },
      orderBy: { joinedAt: "asc" },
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
    }),
    canSeeAllUsers
      ? prisma.user.findMany({
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            designation: true,
            systemRole: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const tasks: BoardTask[] = rawTasks.map((t) => ({
    id: t.id,
    issueNumber: t.issueNumber,
    title: t.title,
    description: t.description,
    type: t.type,
    status: t.status,
    priority: t.priority,
    position: t.position,
    dueDate: t.dueDate ? t.dueDate.toISOString() : null,
    projectId: t.projectId,
    assigneeId: t.assigneeId,
    assignee: t.assignee,
    commentCount: t._count.comments,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  }));

  const members: MemberItem[] = rawMembers.map((m) => ({
    id: m.id,
    userId: m.userId,
    role: m.role,
    joinedAt: m.joinedAt.toISOString(),
    user: m.user,
  }));

  return { tasks, members, workspaceUsers };
}

export async function getProjectMembers(projectId: string): Promise<{
  members: MemberItem[];
  workspaceUsers: WorkspaceUserOption[];
  memberWorkloads: Record<string, MemberWorkloadStats>;
  canViewPresence: boolean;
}> {
  const { role } = await requireProjectAccess(projectId);
  const canViewPresence = role === "ADMIN" || role === "PROJECT_MANAGER";
  const todayKey = getTodayDateKey();

  const [rawMembers, projectTasks, workspaceUsers] = await Promise.all([
    prisma.projectMember.findMany({
      where: { projectId },
      orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            designation: true,
            ...(canViewPresence
              ? {
                  isOnline: true,
                  lastSeenAt: true,
                  workDayDate: true,
                  workedSecondsToday: true,
                  totalWorkedSeconds: true,
                }
              : {}),
          },
        },
      },
    }),
    prisma.task.findMany({
      where: { projectId, assigneeId: { not: null } },
      select: { assigneeId: true, status: true },
    }),
    canViewPresence
      ? prisma.user.findMany({
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            designation: true,
            systemRole: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const memberWorkloads: Record<string, MemberWorkloadStats> = {};
  for (const m of rawMembers) {
    memberWorkloads[m.userId] = {
      TODO: 0,
      IN_PROGRESS: 0,
      IN_REVIEW: 0,
      DONE: 0,
      total: 0,
    };
  }
  for (const t of projectTasks) {
    if (!t.assigneeId) continue;
    if (!memberWorkloads[t.assigneeId]) {
      memberWorkloads[t.assigneeId] = {
        TODO: 0,
        IN_PROGRESS: 0,
        IN_REVIEW: 0,
        DONE: 0,
        total: 0,
      };
    }
    memberWorkloads[t.assigneeId][t.status] += 1;
    memberWorkloads[t.assigneeId].total += 1;
  }

  return {
    canViewPresence,
    members: rawMembers.map((m) => ({
      id: m.id,
      userId: m.userId,
      role: m.role,
      joinedAt: m.joinedAt.toISOString(),
      user: {
        id: m.user.id,
        name: m.user.name,
        email: m.user.email,
        image: m.user.image,
        designation: m.user.designation,
      },
      presence: canViewPresence
        ? toPresenceSnapshot(
            m.user as unknown as {
              isOnline: boolean;
              lastSeenAt: Date | null;
              workDayDate: string | null;
              workedSecondsToday: number;
              totalWorkedSeconds: number;
            },
            todayKey
          )
        : null,
    })),
    workspaceUsers,
    memberWorkloads,
  };
}

export async function getTeamDirectoryData(): Promise<{
  session: Awaited<ReturnType<typeof requireLeadOrAdmin>>["session"];
  navProjects: ProjectNavItem[];
  directory: TeamDirectoryData;
}> {
  const { session, isSuperAdmin } = await requireLeadOrAdmin();
  const todayKey = getTodayDateKey();

  const [{ navProjects }, users, projects] = await Promise.all([
    getNavProjectsForUser(session.user.id, isSuperAdmin),
    prisma.user.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        designation: true,
        systemRole: true,
        isOnline: true,
        lastSeenAt: true,
        workDayDate: true,
        workedSecondsToday: true,
        totalWorkedSeconds: true,
        memberships: {
          select: {
            projectId: true,
            role: true,
            project: {
              select: { id: true, name: true, key: true },
            },
          },
        },
      },
    }),
    isSuperAdmin
      ? prisma.project.findMany({
          orderBy: { name: "asc" },
          include: {
            tasks: {
              where: { assigneeId: { not: null } },
              select: {
                id: true,
                issueNumber: true,
                title: true,
                status: true,
                priority: true,
                assigneeId: true,
              },
            },
          },
        })
      : prisma.projectMember
          .findMany({
            where: {
              userId: session.user.id,
              role: { in: ["ADMIN", "PROJECT_MANAGER"] },
            },
            orderBy: { project: { name: "asc" } },
            include: {
              project: {
                include: {
                  tasks: {
                    where: { assigneeId: { not: null } },
                    select: {
                      id: true,
                      issueNumber: true,
                      title: true,
                      status: true,
                      priority: true,
                      assigneeId: true,
                    },
                  },
                },
              },
            },
          })
          .then((rows) =>
            rows.map((r) => ({ ...r.project, role: r.role }))
          ),
  ]);

  const manageableProjects = projects.map((p) => ({
    id: p.id,
    name: p.name,
    key: p.key,
    role: ("role" in p
      ? (p as { role: ProjectRole }).role
      : "ADMIN") as ProjectRole,
  }));

  const manageableSet = new Set(manageableProjects.map((p) => p.id));

  const userTaskStats = new Map<
    string,
    {
      counts: TeamDirectoryData["users"][number]["workload"];
      activeTickets: ActiveTicketRef[];
    }
  >();

  for (const u of users) {
    userTaskStats.set(u.id, {
      counts: {
        TODO: 0,
        IN_PROGRESS: 0,
        IN_REVIEW: 0,
        DONE: 0,
        total: 0,
        active: 0,
      },
      activeTickets: [],
    });
  }

  for (const p of projects) {
    for (const t of p.tasks) {
      if (!t.assigneeId) continue;
      const entry = userTaskStats.get(t.assigneeId);
      if (!entry) continue;
      entry.counts[t.status] += 1;
      entry.counts.total += 1;
      if (t.status !== "DONE") {
        entry.counts.active += 1;
        entry.activeTickets.push({
          id: t.id,
          key: `${p.key}-${t.issueNumber}`,
          title: t.title,
          status: t.status,
          priority: t.priority,
          projectId: p.id,
          projectName: p.name,
        });
      }
    }
  }

  return {
    session,
    navProjects,
    directory: {
      isSuperAdmin,
      manageableProjects,
      users: users.map((u) => {
        const stats = userTaskStats.get(u.id)!;
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          image: u.image,
          designation: u.designation,
          systemRole: u.systemRole,
          presence: toPresenceSnapshot(u, todayKey),
          memberships: u.memberships
            .filter((m) => isSuperAdmin || manageableSet.has(m.projectId))
            .map((m) => ({
              projectId: m.project.id,
              projectKey: m.project.key,
              projectName: m.project.name,
              role: m.role,
            })),
          workload: stats.counts,
          activeTickets: stats.activeTickets,
        };
      }),
    },
  };
}

export async function getProfilePageData() {
  const session = await requirePageSession();

  const [accounts, projectCount, taskCount, navResult] = await Promise.all([
    prisma.account.findMany({
      where: { userId: session.user.id },
      select: { providerId: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.projectMember.count({
      where: { userId: session.user.id },
    }),
    prisma.task.count({
      where: { assigneeId: session.user.id },
    }),
    getNavProjectsForUser(
      session.user.id,
      session.user.systemRole === "SUPER_ADMIN"
    ),
  ]);

  return {
    session,
    providers: accounts.map((a) => ({
      providerId: a.providerId,
      connectedAt: a.createdAt.toISOString(),
    })),
    stats: {
      projectCount,
      assignedTaskCount: taskCount,
    },
    navProjects: navResult.navProjects,
    isLead: navResult.isLead,
  };
}
