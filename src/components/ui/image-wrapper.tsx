import { useState } from "react";

import { cn } from "#/lib/utils";

type ImageWrapperProps = {
  alt: string;
  className?: string;
  /** Set for an image people see first, so it does not wait for the page to load. */
  priority?: boolean;
  src?: string | null;
};

function getInitials(name: string) {
  const words = name.split(/\s+/).filter((word) => /^[\p{L}\p{N}]/u.test(word));
  return words
    .slice(0, 2)
    .map((word) => [...word][0].toUpperCase())
    .join("");
}

/** Shows an image, or the initials of what it stands for when there is none or it fails to load. */
export default function ImageWrapper({ alt, className, priority, src }: ImageWrapperProps) {
  const [failedSource, setFailedSource] = useState<string>();

  if (!src || src === failedSource) {
    return (
      <span
        role={"img"}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className={cn(
          "@container-size grid place-items-center overflow-hidden bg-accent text-accent-foreground select-none",
          className,
        )}
      >
        <span
          aria-hidden={"true"}
          className={"text-[clamp(1rem,26cqmin,2.75rem)] leading-none font-semibold tracking-tight"}
        >
          {getInitials(alt)}
        </span>
      </span>
    );
  }

  return (
    <img
      className={cn("block object-cover", className)}
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      onError={() => setFailedSource(src)}
    />
  );
}
