type AdminRequestOptions<T> = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  isResponse?: (value: unknown) => value is T;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getErrorMessage(value: unknown) {
  if (!isRecord(value) || !isRecord(value.error)) {
    return undefined;
  }
  return typeof value.error.message === "string"
    ? value.error.message
    : undefined;
}

export async function requestAdminApi<T>(
  url: string,
  options: AdminRequestOptions<T> = {},
): Promise<T> {
  const response = await fetch(url, {
    method: options.method ?? "GET",
    cache: "no-store",
    signal: options.signal,
    ...(options.body === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(options.body),
        }),
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error("The admin request could not be completed.");
    }
    throw new Error("The server returned an invalid admin response.");
  }

  if (!response.ok) {
    throw new Error(
      getErrorMessage(payload) ?? "The admin request could not be completed.",
    );
  }
  if (
    !isRecord(payload) ||
    payload.success !== true ||
    !Object.prototype.hasOwnProperty.call(payload, "data")
  ) {
    throw new Error("The server returned an invalid admin response.");
  }

  const data: unknown = payload.data;
  if (options.isResponse && !options.isResponse(data)) {
    throw new Error("The server returned an invalid admin response.");
  }
  return data as T;
}

