import { Prisma } from "@/app/generated/prisma/client";
import { requireAdminApi } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export function apiError(
  code: string,
  message: string,
  status: number,
): Response {
  return Response.json(
    { success: false, error: { code, message } },
    { status },
  );
}

export function apiSuccess<T>(data: T, status = 200): Response {
  return Response.json({ success: true, data }, { status });
}

export function apiCollection<T>(data: T[]): Response {
  return Response.json({ success: true, data, count: data.length });
}

export async function requireOttAdminApi() {
  const access = await requireAdminApi();
  if (!access.authorized) {
    const unauthenticated = access.response.status === 401;
    return {
      authorized: false as const,
      response: apiError(
        unauthenticated ? "UNAUTHORIZED" : "FORBIDDEN",
        unauthenticated ? "Authentication is required." : "Admin access is required.",
        unauthenticated ? 401 : 403,
      ),
    };
  }
  return { authorized: true as const, user: access.user };
}

export async function readJsonBody(
  request: Request,
): Promise<{ success: true; data: unknown } | { success: false; response: Response }> {
  try {
    return { success: true, data: await request.json() };
  } catch {
    return {
      success: false,
      response: apiError("INVALID_JSON", "Request body must be valid JSON.", 400),
    };
  }
}

export function unsupportedQuery(
  searchParams: URLSearchParams,
  allowedParameters: string[],
): Response | null {
  for (const key of searchParams.keys()) {
    if (!allowedParameters.includes(key)) {
      return apiError("INVALID_QUERY", `Unsupported query parameter: ${key}.`, 400);
    }
    if (searchParams.getAll(key).length > 1) {
      return apiError(
        "INVALID_QUERY",
        `Query parameter "${key}" must be provided only once.`,
        400,
      );
    }
  }
  return null;
}

export function invalidInput(message: string): Response {
  return apiError("VALIDATION_ERROR", message, 400);
}

export function notFound(resource: string): Response {
  return apiError("NOT_FOUND", `${resource} was not found.`, 404);
}

export function conflict(message: string): Response {
  return apiError("CONFLICT", message, 409);
}

export async function genreIdsExist(ids: string[]): Promise<boolean> {
  if (ids.length === 0) {
    return true;
  }
  const count = await prisma.genre.count({ where: { id: { in: ids } } });
  return count === ids.length;
}

export function prismaErrorResponse(error: unknown, operation: string): Response {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return conflict("A record with the same unique value already exists.");
    }
    if (error.code === "P2003") {
      return conflict("A related record prevents this operation.");
    }
    if (error.code === "P2025") {
      return notFound("Requested record");
    }
    if (error.code === "P2034") {
      return conflict("The record changed during this operation. Please retry.");
    }
  }

  const errorType = error instanceof Error ? error.name : "UnknownError";
  console.error(`${operation} failed (${errorType}).`);
  return apiError(
    "DATABASE_ERROR",
    "The database could not complete this request.",
    503,
  );
}
