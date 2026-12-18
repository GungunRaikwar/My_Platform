import {
  apiCollection,
  apiSuccess,
  conflict,
  invalidInput,
  prismaErrorResponse,
  readJsonBody,
  requireOttAdminApi,
  unsupportedQuery,
} from "@/lib/ott-admin-api";
import { prisma } from "@/lib/prisma";
import { parseProviderInput } from "@/lib/provider-validation";

export async function GET(request: Request) {
  const access = await requireOttAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const queryError = unsupportedQuery(new URL(request.url).searchParams, []);
  if (queryError) {
    return queryError;
  }

  try {
    const providers = await prisma.provider.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { plans: true } } },
    });
    return apiCollection(providers);
  } catch (error) {
    return prismaErrorResponse(error, "Admin provider query");
  }
}

export async function POST(request: Request) {
  const access = await requireOttAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const body = await readJsonBody(request);
  if (!body.success) {
    return body.response;
  }

  const parsed = parseProviderInput(body.data);
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }
  const { name, slug } = parsed.data;
  if (!name || !slug) {
    return invalidInput("Provider name and slug are required.");
  }

  try {
    const duplicate = await prisma.provider.findFirst({
      where: {
        OR: [
          { name: { equals: name, mode: "insensitive" } },
          { slug },
        ],
      },
      select: { id: true },
    });
    if (duplicate) {
      return conflict("A provider with this name or slug already exists.");
    }

    const provider = await prisma.provider.create({
      data: {
        name,
        slug,
        logoUrl: parsed.data.logoUrl ?? null,
        description: parsed.data.description ?? null,
        isActive: parsed.data.isActive ?? true,
      },
      include: { _count: { select: { plans: true } } },
    });
    return apiSuccess(provider, 201);
  } catch (error) {
    return prismaErrorResponse(error, "Admin provider creation");
  }
}

