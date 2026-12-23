import { type ImgHTMLAttributes, type SyntheticEvent, useState } from "react";

import { AvatarImage } from "#/components/ui/avatar";
import { cn } from "#/lib/utils";

type ImageWrapperProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt"> & {
  src?: string | null;
  alt?: string;
  avatar?: boolean;
  fill?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
};

function getInitials(name: string) {
  const words = name.split(/\s+/).filter((word) => /^[\p{L}\p{N}]/u.test(word));
  return words
    .slice(0, 2)
    .map((word) => [...word][0].toUpperCase())
    .join("");
}

/** Shows an image, or the initials of what it stands for when there is none or it fails to load. */
export default function ImageWrapper(props: ImageWrapperProps) {
  const [failedSource, setFailedSource] = useState<string>();

  const { alt = "", avatar, fill, priority, src, unoptimized: _unoptimized, onError, ...imageProps } = props;

  if (avatar) return <AvatarImage className={props.className} src={src ?? undefined} alt={alt} />;

  function handleError(event: SyntheticEvent<HTMLImageElement>) {
    setFailedSource(src ?? undefined);
    onError?.(event);
  }

  if (!src || src === failedSource) {
    return (
      <span
        role={"img"}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className={cn(
          "@container-size grid place-items-center overflow-hidden bg-accent text-accent-foreground select-none",
          props.className,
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
      {...imageProps}
      className={cn("block object-cover", props.className)}
      src={src}
      alt={alt}
      width={fill ? undefined : props.width}
      height={fill ? undefined : props.height}
      loading={priority ? "eager" : "lazy"}
      onError={handleError}
    />
  );
}
