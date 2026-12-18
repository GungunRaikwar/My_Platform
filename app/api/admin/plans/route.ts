import type { Prisma } from "@/app/generated/prisma/client";
import { requireAdminApi } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { parseRechargePlanInput } from "@/lib/recharge-plan-validation";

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

export async function GET(request: Request) {
  const access = await requireAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const searchParams = new URL(request.url).searchParams;
  for (const key of searchParams.keys()) {
    if (key !== "search" && key !== "providerId") {
      return invalidRequest(`Unsupported query parameter: ${key}.`);
    }
    if (searchParams.getAll(key).length > 1) {
      return invalidRequest(`Query parameter "${key}" must be provided only once.`);
    }
  }

  const search = searchParams.get("search")?.trim() ?? "";
  const providerId = searchParams.get("providerId")?.trim() ?? "";
  if (search.length > 100) {
    return invalidRequest("Search must be 100 characters or fewer.");
  }
  if (providerId.length > 128) {
    return invalidRequest("Provider filter is invalid.");
  }

  const where: Prisma.RechargePlanWhereInput = {};
  if (providerId) {
    where.providerId = providerId;
  }
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      {
        provider: {
          is: { name: { contains: search, mode: "insensitive" } },
        },
      },
    ];
  }

  try {
    const [plans, providers] = await Promise.all([
      prisma.rechargePlan.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { name: "asc" }],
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
      }),
      prisma.provider.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true, slug: true, isActive: true },
      }),
    ]);

    return Response.json({
      success: true,
      data: plans,
      providers,
      count: plans.length,
    });
  } catch (error) {
    return databaseError("Admin recharge plan query failed", error);
  }
}

export async function POST(request: Request) {
  const access = await requireAdminApi();
  if (!access.authorized) {
    return access.response;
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

    const plan = await prisma.rechargePlan.create({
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

    return Response.json({ success: true, data: plan }, { status: 201 });
  } catch (error) {
    return databaseError("Admin recharge plan creation failed", error);
  }
}
