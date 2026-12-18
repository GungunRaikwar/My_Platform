import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const access = await requireAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  try {
    await prisma.$queryRaw`SELECT 1`;

    return NextResponse.json({
      success: true,
      message: "PostgreSQL database connected successfully.",
    });
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "UnknownError";
    console.error(`Database connectivity check failed (${errorType}).`);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to connect to the database.",
      },
      { status: 503 },
    );
  }
}
