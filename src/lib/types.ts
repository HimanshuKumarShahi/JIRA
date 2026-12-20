import type {
  Designation,
  IssueType,
  Priority,
  ProjectRole,
  Status,
  SystemRole,
} from "@/generated/prisma/enums";

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

export interface UserPresenceSnapshot {
  isOnline: boolean;
  lastSeenAt: string | null;
  workedSecondsToday: number;
  totalWorkedSeconds: number;
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  image: string | null;
  designation: Designation;
  systemRole?: SystemRole;
  workedSecondsToday?: number;
  totalWorkedSeconds?: number;
}

export interface WorkspaceUserOption {
  id: string;
  name: string;
  email: string;
  image: string | null;
  designation: Designation;
  systemRole: SystemRole;
}

export interface ProjectNavItem {
  id: string;
  name: string;
  key: string;
  role: ProjectRole;
}

export interface ProjectCardData {
  id: string;
  name: string;
  key: string;
  description: string | null;
  role: ProjectRole;
  taskCounts: {
    TODO: number;
    IN_PROGRESS: number;
    IN_REVIEW: number;
    DONE: number;
    total: number;
  };
  members: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    role: ProjectRole;
  }[];
  updatedAt: string;
}

export interface MemberItem {
  id: string;
  userId: string;
  role: ProjectRole;
  joinedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    designation: Designation;
  };
  presence?: UserPresenceSnapshot | null;
}

export interface MemberWorkloadStats {
  TODO: number;
  IN_PROGRESS: number;
  IN_REVIEW: number;
  DONE: number;
  total: number;
}

export interface TaskCommentItem {
  id: string;
  content: string;
  createdAt: string;
  authorId: string;
  author: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    designation: Designation;
  };
}

export interface BoardTask {
  id: string;
  issueNumber: number;
  title: string;
  description: string | null;
  type: IssueType;
  status: Status;
  priority: Priority;
  position: number;
  dueDate: string | null;
  projectId: string;
  assigneeId: string | null;
  assignee: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    designation: Designation;
  } | null;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDetail {
  id: string;
  name: string;
  key: string;
  description: string | null;
  ownerId: string;
  issueCounter: number;
  currentRole: ProjectRole;
}

export interface ActiveTicketRef {
  id: string;
  key: string;
  title: string;
  status: Status;
  priority: Priority;
  projectId: string;
  projectName: string;
}

export interface UserWorkloadItem {
  user: WorkspaceUserOption;
  presence: UserPresenceSnapshot;
  counts: {
    TODO: number;
    IN_PROGRESS: number;
    IN_REVIEW: number;
    DONE: number;
    total: number;
    active: number;
  };
  overdueCount: number;
  projectCount: number;
  activeTickets: ActiveTicketRef[];
}

export interface AssignedTicketItem {
  id: string;
  issueNumber: number;
  title: string;
  status: Status;
  priority: Priority;
  type: IssueType;
  dueDate: string | null;
  projectId: string;
  projectKey: string;
  projectName: string;
}

export interface DashboardData {
  session: {
    sessionId: string;
    user: UserSummary & {
      systemRole: SystemRole;
      emailVerified: boolean;
      workedSecondsToday: number;
      totalWorkedSeconds: number;
    };
  };
  isLead: boolean;
  isSuperAdmin: boolean;
  projects: ProjectCardData[];
  myTasks: AssignedTicketItem[];
  statusTotals: {
    TODO: number;
    IN_PROGRESS: number;
    IN_REVIEW: number;
    DONE: number;
    total: number;
  };
  priorityTotals: {
    URGENT: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
  workloads: UserWorkloadItem[];
  workspaceUsers: WorkspaceUserOption[];
}

export interface TeamDirectoryUser extends WorkspaceUserOption {
  presence: UserPresenceSnapshot;
  memberships: {
    projectId: string;
    projectKey: string;
    projectName: string;
    role: ProjectRole;
  }[];
  workload: {
    TODO: number;
    IN_PROGRESS: number;
    IN_REVIEW: number;
    DONE: number;
    total: number;
    active: number;
  };
  activeTickets: ActiveTicketRef[];
}

export interface TeamDirectoryData {
  isSuperAdmin: boolean;
  users: TeamDirectoryUser[];
  manageableProjects: {
    id: string;
    name: string;
    key: string;
    role: ProjectRole;
  }[];
}
