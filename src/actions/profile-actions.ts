"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getErrorMessage, requireSession } from "@/lib/permissions";
import type { ActionResult, UserSummary } from "@/lib/types";
import { getFirstZodError, updateProfileSchema } from "@/lib/validators";

export async function updateProfile(
  input: unknown
): Promise<ActionResult<UserSummary>> {
  try {
    const session = await requireSession();
    const parsed = updateProfileSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: getFirstZodError(parsed.error) };
    }

    const { name, image, designation } = parsed.data;

    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name,
        image: image || null,
        designation,
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        designation: true,
        systemRole: true,
      },
    });

    revalidatePath("/profile");
    revalidatePath("/projects");
    return { success: true, data: updated };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}
