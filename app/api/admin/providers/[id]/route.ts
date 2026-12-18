import { Prisma } from "@/app/generated/prisma/client";
import {
  apiSuccess,
  conflict,
  invalidInput,
  notFound,
  prismaErrorResponse,
  readJsonBody,
  requireOttAdminApi,
  unsupportedQuery,
} from "@/lib/ott-admin-api";
import { prisma } from "@/lib/prisma";
import { parseProviderInput } from "@/lib/provider-validation";

type RouteContext = { params: Promise<{ id: string }> };

function parseId(value: string) {
  const id = value.trim();
  return id && id.length <= 128 && !id.includes("\0") ? id : null;
}

export async function GET(request: Request, context: RouteContext) {
  const access = await requireOttAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const queryError = unsupportedQuery(new URL(request.url).searchParams, []);
  if (queryError) {
    return queryError;
  }
  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) {
    return invalidInput("Provider ID is invalid.");
  }

  try {
    const provider = await prisma.provider.findUnique({
      where: { id },
      include: { _count: { select: { plans: true } } },
    });
    return provider ? apiSuccess(provider) : notFound("Provider");
  } catch (error) {
    return prismaErrorResponse(error, "Admin provider query");
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const access = await requireOttAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) {
    return invalidInput("Provider ID is invalid.");
  }

  const body = await readJsonBody(request);
  if (!body.success) {
    return body.response;
  }

  const parsed = parseProviderInput(body.data);
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }
  if (Object.keys(parsed.data).length === 0) {
    return invalidInput("Provide at least one provider field to update.");
  }

  try {
    if (parsed.data.name || parsed.data.slug) {
      const duplicate = await prisma.provider.findFirst({
        where: {
          id: { not: id },
          OR: [
            ...(parsed.data.name
              ? [{ name: { equals: parsed.data.name, mode: "insensitive" as const } }]
              : []),
            ...(parsed.data.slug ? [{ slug: parsed.data.slug }] : []),
          ],
        },
        select: { id: true },
      });
      if (duplicate) {
        return conflict("A provider with this name or slug already exists.");
      }
    }

    const provider = await prisma.provider.update({
      where: { id },
      data: parsed.data,
      include: { _count: { select: { plans: true } } },
    });
    return apiSuccess(provider);
  } catch (error) {
    return prismaErrorResponse(error, "Admin provider update");
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const access = await requireOttAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) {
    return invalidInput("Provider ID is invalid.");
  }

  try {
    const result = await prisma.$transaction(
      async (transaction) => {
        const provider = await transaction.provider.findUnique({
          where: { id },
          select: {
            id: true,
            _count: { select: { plans: true } },
          },
        });
        if (!provider) {
          return { kind: "missing" as const };
        }
        if (provider._count.plans > 0) {
          return {
            kind: "referenced" as const,
            plans: provider._count.plans,
          };
        }
        await transaction.provider.delete({ where: { id } });
        return { kind: "deleted" as const };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (result.kind === "missing") {
      return notFound("Provider");
    }
    if (result.kind === "referenced") {
      return conflict(
        `Provider is used by ${result.plans} recharge plan(s) and cannot be deleted.`,
      );
    }
    return apiSuccess({ id });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return conflict("A related recharge plan prevents this provider from being deleted.");
    }
    return prismaErrorResponse(error, "Admin provider deletion");
  }
}

