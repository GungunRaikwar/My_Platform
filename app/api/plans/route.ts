import { NextResponse } from "next/server";
import type { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const allowedParameters = new Set([
  "provider",
  "search",
  "minPrice",
  "maxPrice",
  "sortBy",
  "sortOrder",
]);

type ParsedPrice = { value: number | undefined; error?: string };

function parsePrice(value: string | null, label: string): ParsedPrice {
  if (value === null) {
    return { value: undefined };
  }

  if (!/^\d+$/.test(value)) {
    return { value: undefined, error: `${label} must be a non-negative integer.` };
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    return { value: undefined, error: `${label} is outside the supported range.` };
  }

  return { value: parsed };
}

function invalidQuery(message: string) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "INVALID_QUERY",
        message,
      },
    },
    { status: 400 },
  );
}

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;

  for (const key of searchParams.keys()) {
    if (!allowedParameters.has(key)) {
      return invalidQuery(`Unsupported query parameter: ${key}.`);
    }

    if (searchParams.getAll(key).length > 1) {
      return invalidQuery(`Query parameter "${key}" must be provided only once.`);
    }
  }

  const providerSlug = searchParams.get("provider");
  if (
    providerSlug !== null &&
    (providerSlug.length > 80 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(providerSlug))
  ) {
    return invalidQuery("Provider must be a valid provider slug.");
  }

  const rawSearch = searchParams.get("search");
  const search = rawSearch?.trim();
  if (search && search.length > 100) {
    return invalidQuery("Search must be 100 characters or fewer.");
  }

  const minimum = parsePrice(searchParams.get("minPrice"), "minPrice");
  if (minimum.error) {
    return invalidQuery(minimum.error);
  }

  const maximum = parsePrice(searchParams.get("maxPrice"), "maxPrice");
  if (maximum.error) {
    return invalidQuery(maximum.error);
  }

  if (
    minimum.value !== undefined &&
    maximum.value !== undefined &&
    minimum.value > maximum.value
  ) {
    return invalidQuery("minPrice cannot be greater than maxPrice.");
  }

  const requestedSort = searchParams.get("sortBy") ?? "price";
  if (!["price", "validity", "validityDays"].includes(requestedSort)) {
    return invalidQuery("sortBy must be price or validityDays.");
  }
  const sortBy = requestedSort === "validity" ? "validityDays" : requestedSort;

  const sortOrder = searchParams.get("sortOrder") ?? "asc";
  if (sortOrder !== "asc" && sortOrder !== "desc") {
    return invalidQuery("sortOrder must be asc or desc.");
  }

  const where: Prisma.RechargePlanWhereInput = {
    isActive: true,
    provider: {
      is: { isActive: true },
    },
  };

  if (providerSlug) {
    where.provider = {
      is: { isActive: true, slug: providerSlug.toLowerCase() },
    };
  }

  if (search) {
    where.name = {
      contains: search,
      mode: "insensitive",
    };
  }

  if (minimum.value !== undefined || maximum.value !== undefined) {
    where.price = {
      ...(minimum.value !== undefined ? { gte: minimum.value } : {}),
      ...(maximum.value !== undefined ? { lte: maximum.value } : {}),
    };
  }

  const orderBy: Prisma.RechargePlanOrderByWithRelationInput[] =
    sortBy === "validityDays"
      ? [{ validityDays: sortOrder }, { price: "asc" }, { id: "asc" }]
      : [{ price: sortOrder }, { validityDays: "asc" }, { id: "asc" }];

  try {
    const plans = await prisma.rechargePlan.findMany({
      where,
      orderBy,
      include: {
        provider: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            description: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: plans,
      count: plans.length,
    });
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "UnknownError";
    console.error(`Recharge plans query failed (${errorType}).`);

    return NextResponse.json(
      {
        success: false,
        error: {
          code: "DATABASE_UNAVAILABLE",
          message: "Unable to fetch recharge plans.",
        },
      },
      { status: 503 },
    );
  }
}
