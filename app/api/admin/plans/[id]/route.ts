import { Prisma } from "@/app/generated/prisma/client";
import { requireAdminApi } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { parseRechargePlanInput } from "@/lib/recharge-plan-validation";

type RouteContext = { params: Promise<{ id: string }> };

function invalidRequest(message: string, status = 400) {
  return Response.json(
    { success: false, error: { code: "INVALID_PLAN", message } },
    { status },
  );
}

function databaseError(message: string, error: unknown) {
  const errorType = error instanceof Error ? error.name : "UnknownError";
  console.error(`${message} (${errorType}).`);
  return Response.json(
    { success: false, error: { code: "DATABASE_ERROR", message } },
    { status: 503 },
  );
}

export async function PATCH(request: Request, context: RouteContext) {
  const access = await requireAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const { id } = await context.params;
  if (!id || id.length > 128) {
    return invalidRequest("Plan ID is invalid.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return invalidRequest("Request body must be valid JSON.");
  }

  const parsed = parseRechargePlanInput(body);
  if (!parsed.success) {
    return invalidRequest(parsed.error);
  }

  try {
    const provider = await prisma.provider.findUnique({
      where: { id: parsed.data.providerId },
      select: { id: true },
    });
    if (!provider) {
      return invalidRequest("Selected provider does not exist.");
    }

    const plan = await prisma.rechargePlan.update({
      where: { id },
      data: parsed.data,
      include: {
        provider: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            description: true,
            isActive: true,
          },
        },
      },
    });

    return Response.json({ success: true, data: plan });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return invalidRequest("Recharge plan was not found.", 404);
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return invalidRequest("Selected provider does not exist.", 400);
    }
    return databaseError("Admin recharge plan update failed", error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const access = await requireAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const { id } = await context.params;
  if (!id || id.length > 128) {
    return invalidRequest("Plan ID is invalid.");
  }

  try {
    await prisma.rechargePlan.delete({ where: { id } });
    return Response.json({ success: true });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return invalidRequest("Recharge plan was not found.", 404);
    }
    return databaseError("Admin recharge plan deletion failed", error);
  }
}
