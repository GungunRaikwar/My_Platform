"use client";

import { useState } from "react";

/* eslint-disable @next/next/no-img-element */
export default function MediaImage({
  src,
  alt,
  className,
}: {
  src: string | null;
  alt: string;
  className: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return null;
  }

  // Keep admin-provided image URLs client-loaded rather than proxying arbitrary hosts.
  return (
    <img
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      src={src}
    />
  );
}
