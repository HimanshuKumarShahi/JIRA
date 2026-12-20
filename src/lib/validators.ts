import { z } from "zod";

export const designationEnum = z.enum([
  "SOFTWARE_DEVELOPER",
  "WEB_DEVELOPER",
  "UI_UX_DESIGNER",
  "QA_ENGINEER",
  "DEVOPS_ENGINEER",
  "PRODUCT_MANAGER",
]);

export const projectRoleEnum = z.enum([
  "ADMIN",
  "PROJECT_MANAGER",
  "DEVELOPER",
  "VIEWER",
]);

export const statusEnum = z.enum([
  "TODO",
  "IN_PROGRESS",
  "IN_REVIEW",
  "DONE",
]);

export const priorityEnum = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);

export const issueTypeEnum = z.enum(["TASK", "BUG", "FEATURE", "STORY"]);

export const loginSchema = z.object({
  email: z.email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(60, "Name must be 60 characters or fewer."),
  email: z.email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
  designation: designationEnum,
});

export const verifyEmailOtpSchema = z.object({
  email: z.email("Please enter a valid email address."),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Verification key must be a 6-digit code."),
});

export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Project name must be at least 3 characters.")
    .max(60, "Project name must be 60 characters or fewer."),
  key: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .pipe(
      z
        .string()
        .regex(
          /^[A-Z0-9]{2,6}$/,
          "Key must be 2–6 uppercase letters or numbers."
        )
    ),
  description: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or fewer.")
    .optional()
    .or(z.literal("")),
});

export const updateProjectSchema = createProjectSchema.extend({
  projectId: z.string().min(1, "Project ID is required."),
});

export const createTaskSchema = z.object({
  projectId: z.string().min(1, "Project ID is required."),
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters.")
    .max(140, "Title must be 140 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(5000, "Description is too long.")
    .optional()
    .or(z.literal("")),
  type: issueTypeEnum.default("TASK"),
  status: statusEnum.default("TODO"),
  priority: priorityEnum.default("MEDIUM"),
  assigneeId: z.string().optional().nullable().or(z.literal("")),
  dueDate: z.string().optional().nullable().or(z.literal("")),
});

export const updateTaskSchema = z.object({
  taskId: z.string().min(1, "Task ID is required."),
  projectId: z.string().min(1, "Project ID is required."),
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters.")
    .max(140, "Title must be 140 characters or fewer.")
    .optional(),
  description: z
    .string()
    .trim()
    .max(5000, "Description is too long.")
    .optional()
    .nullable(),
  type: issueTypeEnum.optional(),
  status: statusEnum.optional(),
  priority: priorityEnum.optional(),
  assigneeId: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
});

export const reorderTasksSchema = z.object({
  projectId: z.string().min(1, "Project ID is required."),
  updates: z
    .array(
      z.object({
        id: z.string().min(1),
        status: statusEnum,
        position: z.number().int().min(0),
      })
    )
    .min(1),
});

export const createCommentSchema = z.object({
  projectId: z.string().min(1),
  taskId: z.string().min(1),
  content: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty.")
    .max(2000, "Comment must be 2000 characters or fewer."),
});

export const inviteMemberSchema = z.object({
  projectId: z.string().min(1),
  email: z.email("Please enter a valid email address."),
  role: projectRoleEnum,
});

export const updateMemberRoleSchema = z.object({
  projectId: z.string().min(1),
  memberId: z.string().min(1),
  role: projectRoleEnum,
});

export const removeMemberSchema = z.object({
  projectId: z.string().min(1),
  memberId: z.string().min(1),
});

export const quickAddMemberSchema = z.object({
  projectId: z.string().min(1),
  userId: z.string().min(1),
  role: projectRoleEnum,
});

export const updateSystemRoleSchema = z.object({
  userId: z.string().min(1),
  systemRole: z.enum(["USER", "SUPER_ADMIN"]),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(60, "Name must be 60 characters or fewer."),
  image: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch {
          return false;
        }
      },
      { message: "Avatar URL must be a valid http(s) URL." }
    )
    .optional()
    .or(z.literal("")),
  designation: designationEnum,
});

export function getFirstZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input provided.";
}
