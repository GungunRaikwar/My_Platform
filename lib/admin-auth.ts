import "server-only";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export type AdminAccess =
  | {
      user: { id: string; role: "ADMIN" };
      reason: null;
    }
  | {
      user: null;
      reason: "unauthenticated" | "forbidden";
    };

export async function getAdminAccess(): Promise<AdminAccess> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return { user: null, reason: "unauthenticated" };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, isActive: true },
  });

  if (!user) {
    return { user: null, reason: "unauthenticated" };
  }
  if (user.role !== "ADMIN" || !user.isActive) {
    return { user: null, reason: "forbidden" };
  }

  return { user: { id: user.id, role: user.role }, reason: null };
}

export async function requireAdminApi() {
  const access = await getAdminAccess();

  if (!access.user) {
    const status = access.reason === "unauthenticated" ? 401 : 403;
    return {
      authorized: false as const,
      response: Response.json(
        { error: access.reason === "unauthenticated" ? "Unauthorized" : "Forbidden" },
        { status },
      ),
    };
  }

  return { authorized: true as const, user: access.user };
}
