export type ProviderInput = {
  name?: string;
  slug?: string;
  logoUrl?: string | null;
  description?: string | null;
  isActive?: boolean;
};

type ParseResult =
  | { success: true; data: ProviderInput }
  | { success: false; error: string };

const allowedFields = new Set([
  "name",
  "slug",
  "logoUrl",
  "description",
  "isActive",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseNullableText(
  value: unknown,
  label: string,
  maximumLength: number,
): { value: string | null } | { error: string } {
  if (value === null) {
    return { value: null };
  }
  if (typeof value !== "string") {
    return { error: `${label} must be text or null.` };
  }
  const text = value.trim();
  if (text.length > maximumLength) {
    return { error: `${label} must be ${maximumLength} characters or fewer.` };
  }
  return { value: text || null };
}

export function parseProviderInput(value: unknown): ParseResult {
  if (!isRecord(value)) {
    return { success: false, error: "Request body must be an object." };
  }

  for (const key of Object.keys(value)) {
    if (!allowedFields.has(key)) {
      return { success: false, error: `Unsupported provider field: ${key}.` };
    }
  }

  const parsed: ProviderInput = {};
  if (Object.hasOwn(value, "name")) {
    if (
      typeof value.name !== "string" ||
      value.name.trim().length < 2 ||
      value.name.trim().length > 80
    ) {
      return {
        success: false,
        error: "Provider name must contain 2 to 80 characters.",
      };
    }
    parsed.name = value.name.trim();
  }

  if (Object.hasOwn(value, "slug")) {
    if (
      typeof value.slug !== "string" ||
      value.slug.length > 80 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug)
    ) {
      return {
        success: false,
        error: "Provider slug must use lowercase letters, numbers, and hyphens.",
      };
    }
    parsed.slug = value.slug;
  }

  if (Object.hasOwn(value, "logoUrl")) {
    const logoUrl = parseNullableText(value.logoUrl, "Logo URL", 2048);
    if ("error" in logoUrl) {
      return { success: false, error: logoUrl.error };
    }
    if (logoUrl.value !== null) {
      const url = logoUrl.value;
      const isRootRelative =
        url.startsWith("/") &&
        !url.startsWith("//") &&
        !url.includes("\\") &&
        !/[\u0000-\u001f]/.test(url);
      let isHttpUrl = false;
      try {
        const parsedUrl = new URL(url);
        isHttpUrl =
          (parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:") &&
          !parsedUrl.username &&
          !parsedUrl.password;
      } catch {
        isHttpUrl = false;
      }
      if (!isRootRelative && !isHttpUrl) {
        return {
          success: false,
          error: "Logo URL must be an HTTP(S) URL or a root-relative path.",
        };
      }
    }
    parsed.logoUrl = logoUrl.value;
  }

  if (Object.hasOwn(value, "description")) {
    const description = parseNullableText(value.description, "Description", 500);
    if ("error" in description) {
      return { success: false, error: description.error };
    }
    parsed.description = description.value;
  }

  if (Object.hasOwn(value, "isActive")) {
    if (typeof value.isActive !== "boolean") {
      return { success: false, error: "isActive must be true or false." };
    }
    parsed.isActive = value.isActive;
  }

  return { success: true, data: parsed };
}
