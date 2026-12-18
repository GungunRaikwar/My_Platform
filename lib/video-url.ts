const supportedVideoPath = /\.(?:mp4|webm|ogg)$/i;

function allowedHosts() {
  return new Set(
    (process.env.PUBLIC_VIDEO_ALLOWED_HOSTS ?? "")
      .split(",")
      .map((host) => host.trim().toLowerCase().replace(/\.$/, ""))
      .filter((host) => host.length > 0 && !/[:/?#*@]/.test(host)),
  );
}

export function normalizeAuthorizedVideoUrl(
  value: string | null | undefined,
): string | null {
  if (!value || value.trim() !== value || /[\u0000-\u0020\u007f]/.test(value)) {
    return null;
  }

  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      url.hash ||
      !allowedHosts().has(hostname) ||
      !supportedVideoPath.test(url.pathname)
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

export function videoUrlValidationError(value: unknown): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  if (
    typeof value !== "string" ||
    !normalizeAuthorizedVideoUrl(value)
  ) {
    return "Video URL must be an HTTPS URL on an allowed host, without query parameters, ending in .mp4, .webm, or .ogg.";
  }
  return null;
}
