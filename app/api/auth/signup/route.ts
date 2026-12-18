import bcrypt from "bcryptjs";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  isValidEmail,
  isValidNewPassword,
  normalizeEmail,
} from "@/lib/auth-validation";

function invalidRequest(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return invalidRequest("Invalid request body.");
  }

  if (!isRecord(body)) {
    return invalidRequest("Invalid request body.");
  }

  const name = body.name;
  const rawEmail = body.email;
  const password = body.password;

  if (
    typeof name !== "string" ||
    typeof rawEmail !== "string" ||
    typeof password !== "string"
  ) {
    return invalidRequest("Name, email, and password are required.");
  }

  const trimmedName = name.trim();
  const email = normalizeEmail(rawEmail);

  if (trimmedName.length < 2 || trimmedName.length > 80) {
    return invalidRequest("Name must contain between 2 and 80 characters.");
  }
  if (!isValidEmail(email)) {
    return invalidRequest("Enter a valid email address.");
  }
  if (!isValidNewPassword(password)) {
    return invalidRequest("Password must contain 8 to 72 UTF-8 bytes.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    await prisma.user.create({
      data: {
        name: trimmedName,
        email,
        passwordHash,
        role: "USER",
      },
      select: { id: true },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return invalidRequest("An account with this email already exists.", 409);
    }

    throw error;
  }

  return Response.json({ success: true }, { status: 201 });
}
