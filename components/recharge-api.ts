export type ApiProvider = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  description: string | null;
};

export type ApiRechargePlan = {
  id: string;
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
  createdAt: string;
  updatedAt: string;
  provider: ApiProvider;
};

type ApiSuccess<T> = {
  success: true;
  data: T[];
  count: number;
};

function isApiSuccess<T>(value: unknown): value is ApiSuccess<T> {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    record.success === true &&
    Array.isArray(record.data) &&
    typeof record.count === "number"
  );
}

function getApiError(value: unknown): string | undefined {
  if (typeof value !== "object" || value === null) {
    return undefined;
  }

  const error = (value as Record<string, unknown>).error;
  if (typeof error !== "object" || error === null) {
    return undefined;
  }

  const message = (error as Record<string, unknown>).message;
  return typeof message === "string" ? message : undefined;
}

async function fetchCollection<T>(
  url: string,
  signal: AbortSignal,
  fallbackMessage: string,
): Promise<T[]> {
  const response = await fetch(url, { cache: "no-store", signal });
  const payload: unknown = await response.json();

  if (!response.ok || !isApiSuccess<T>(payload)) {
    throw new Error(getApiError(payload) ?? fallbackMessage);
  }

  return payload.data;
}

export function fetchProviders(signal: AbortSignal): Promise<ApiProvider[]> {
  return fetchCollection<ApiProvider>(
    "/api/providers",
    signal,
    "Unable to load mobile providers.",
  );
}

export function fetchRechargePlans(
  params: URLSearchParams,
  signal: AbortSignal,
): Promise<ApiRechargePlan[]> {
  const query = params.toString();
  return fetchCollection<ApiRechargePlan>(
    query ? `/api/plans?${query}` : "/api/plans",
    signal,
    "Unable to load recharge plans.",
  );
}
