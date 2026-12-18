export type RechargePlanInput = {
  providerId: string;
  name: string;
  price: number;
  validityDays: number;
  dataPerDay: string;
  totalData: string | null;
  calls: string;
  sms: string | null;
  benefits: string[];
  isActive: boolean;
  isFeatured: boolean;
};

type ParseResult =
  | { success: true; data: RechargePlanInput }
  | { success: false; error: string };

const allowedFields = new Set([
  "providerId",
  "name",
  "price",
  "validityDays",
  "dataPerDay",
  "totalData",
  "calls",
  "sms",
  "benefits",
  "isActive",
  "isFeatured",
]);

const requiredFields = [...allowedFields];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseText(
  value: unknown,
  label: string,
  maximumLength: number,
  minimumLength = 1,
): string | null {
  if (typeof value !== "string") {
    return `${label} must be text.`;
  }

  const text = value.trim();
  if (text.length < minimumLength || text.length > maximumLength) {
    return `${label} must contain ${minimumLength} to ${maximumLength} characters.`;
  }

  return null;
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
    return { error: `${label} must be text or empty.` };
  }

  const text = value.trim();
  if (text.length > maximumLength) {
    return { error: `${label} must be ${maximumLength} characters or fewer.` };
  }

  return { value: text || null };
}

export function parseRechargePlanInput(value: unknown): ParseResult {
  if (!isRecord(value)) {
    return { success: false, error: "Request body must be an object." };
  }

  for (const key of Object.keys(value)) {
    if (!allowedFields.has(key)) {
      return { success: false, error: `Unsupported plan field: ${key}.` };
    }
  }

  for (const field of requiredFields) {
    if (!Object.prototype.hasOwnProperty.call(value, field)) {
      return { success: false, error: `${field} is required.` };
    }
  }

  if (typeof value.providerId !== "string" || value.providerId.trim().length > 128) {
    return { success: false, error: "Choose a valid provider." };
  }
  const providerId = value.providerId.trim();

  const nameError = parseText(value.name, "Name", 120, 2);
  if (nameError) {
    return { success: false, error: nameError };
  }
  if (typeof value.name !== "string") {
    return { success: false, error: "Name must be text." };
  }
  const dataPerDayError = parseText(value.dataPerDay, "Daily data", 80);
  if (dataPerDayError) {
    return { success: false, error: dataPerDayError };
  }
  if (typeof value.dataPerDay !== "string") {
    return { success: false, error: "Daily data must be text." };
  }
  const callsError = parseText(value.calls, "Calls", 200);
  if (callsError) {
    return { success: false, error: callsError };
  }
  if (typeof value.calls !== "string") {
    return { success: false, error: "Calls must be text." };
  }

  if (
    typeof value.price !== "number" ||
    !Number.isSafeInteger(value.price) ||
    value.price < 1 ||
    value.price > 2_147_483_647
  ) {
    return { success: false, error: "Price must be a positive whole number." };
  }
  if (
    typeof value.validityDays !== "number" ||
    !Number.isSafeInteger(value.validityDays) ||
    value.validityDays < 1 ||
    value.validityDays > 2_147_483_647
  ) {
    return { success: false, error: "Validity must be a positive whole number of days." };
  }

  const totalData = parseNullableText(value.totalData, "Total data", 80);
  if ("error" in totalData) {
    return { success: false, error: totalData.error };
  }

  const sms = parseNullableText(value.sms, "SMS", 100);
  if ("error" in sms) {
    return { success: false, error: sms.error };
  }

  if (!Array.isArray(value.benefits) || value.benefits.length > 30) {
    return { success: false, error: "Benefits must be a list of up to 30 text items." };
  }
  const benefits: string[] = [];
  for (const benefit of value.benefits) {
    const benefitError = parseText(benefit, "Benefit", 500);
    if (benefitError) {
      return { success: false, error: benefitError };
    }
    if (typeof benefit !== "string") {
      return { success: false, error: "Benefit must be text." };
    }
    benefits.push(benefit.trim());
  }

  if (typeof value.isActive !== "boolean" || typeof value.isFeatured !== "boolean") {
    return { success: false, error: "Active and featured status must be true or false." };
  }

  return {
    success: true,
    data: {
      providerId,
      name: value.name.trim(),
      price: value.price,
      validityDays: value.validityDays,
      dataPerDay: value.dataPerDay.trim(),
      totalData: totalData.value,
      calls: value.calls.trim(),
      sms: sms.value,
      benefits,
      isActive: value.isActive,
      isFeatured: value.isFeatured,
    },
  };
}
