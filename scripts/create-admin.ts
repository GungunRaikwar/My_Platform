import "dotenv/config";
import bcrypt from "bcryptjs";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  isValidEmail,
  isValidNewPassword,
  normalizeEmail,
} from "@/lib/auth-validation";

async function createInitialAdmin() {
  const rawEmail = process.env.INITIAL_ADMIN_EMAIL;
  const password = process.env.INITIAL_ADMIN_PASSWORD;

  if (!rawEmail || !password) {
    const missing = [
      !rawEmail && "INITIAL_ADMIN_EMAIL",
      !password && "INITIAL_ADMIN_PASSWORD",
    ].filter(Boolean);
    throw new Error(`Missing required environment variable(s): ${missing.join(", ")}.`);
  }

  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    throw new Error("INITIAL_ADMIN_EMAIL must be a valid email address.");
  }
  if (!isValidNewPassword(password)) {
    throw new Error("INITIAL_ADMIN_PASSWORD must contain 8 to 72 UTF-8 bytes.");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    console.info("An account already exists for that email; no changes were made.");
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    await prisma.user.create({
      data: {
        name: "Administrator",
        email,
        passwordHash,
        role: "ADMIN",
        isActive: true,
      },
      select: { id: true },
    });
    console.info("Initial admin account created.");
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      console.info("An account already exists for that email; no changes were made.");
      return;
    }

    throw error;
  }
}

function getSafeErrorMessage(error: unknown): string {
  let message = error instanceof Error ? error.message : "Unknown failure.";

  for (const [name, value] of Object.entries(process.env)) {
    if (
      value &&
      /DATABASE_URL|SECRET|PASSWORD|TOKEN|PRIVATE_KEY|INITIAL_ADMIN_EMAIL/i.test(name)
    ) {
      message = message.split(value).join("[redacted]");
    }
  }

  return message.replace(
    /(?:postgres(?:ql)?):\/\/[^\s"'<>]+/gi,
    "[redacted database URL]",
  );
}

createInitialAdmin()
  .catch((error: unknown) => {
    const errorType = error instanceof Error ? error.name : "UnknownError";
    console.error(
      `Initial admin creation failed (${errorType}): ${getSafeErrorMessage(error)}`,
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
