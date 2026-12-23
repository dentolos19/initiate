import { StarIcon } from "lucide-react";

import { cn } from "#/lib/utils";

export default function Stars(props: { className?: string; value: number }) {
  return (
    <span role={"img"} aria-label={`${props.value} out of 5 stars`} className={cn("flex gap-0.5", props.className)}>
      {Array.from({ length: 5 }, (_, index) => (
        <StarIcon
          key={index}
          aria-hidden={"true"}
          className={cn("size-3.5", index < props.value ? "fill-warning text-warning" : "text-border")}
        />
      ))}
    </span>
  );
}
