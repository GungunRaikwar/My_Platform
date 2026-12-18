"use client";

import { useState } from "react";

function sourceType(url: string) {
  const extension = url.split(".").pop()?.toLowerCase();
  if (extension === "webm") {
    return "video/webm";
  }
  if (extension === "ogg") {
    return "video/ogg";
  }
  return "video/mp4";
}

export default function VideoPlayer({
  src,
  title,
}: {
  src: string;
  title: string;
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  return (
    <div className="video-player">
      <video
        aria-label={`Video player: ${title}`}
        controls
        onCanPlay={() => {
          setIsLoading(false);
          setHasError(false);
        }}
        onError={() => {
          setIsLoading(false);
          setHasError(true);
        }}
        onLoadStart={() => setIsLoading(true)}
        playsInline
        preload="metadata"
      >
        <source src={src} type={sourceType(src)} />
        Your browser does not support HTML5 video.
      </video>
      {isLoading && <p className="video-player-message" role="status">Loading video...</p>}
      {hasError && (
        <p className="video-player-message video-player-error" role="alert">
          This video is unavailable or your browser cannot play this format.
        </p>
      )}
    </div>
  );
}
