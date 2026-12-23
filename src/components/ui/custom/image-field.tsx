import { ImagePlusIcon, Loader2Icon } from "lucide-react";
import type { ChangeEvent } from "react";

import ImageWrapper from "#/components/ui/wrappers/image";
import { cn } from "#/lib/utils";

/** A file input that looks like the image it holds. Its size comes from `className`. */
export default function ImageField(props: {
  className?: string;
  disabled?: boolean;
  id: string;
  name: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  uploading?: boolean;
  value?: string | null;
}) {
  return (
    <label
      htmlFor={props.id}
      className={cn(
        "group relative grid cursor-pointer place-items-center overflow-hidden rounded-lg border transition-colors",
        "has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50",
        props.value ? "bg-muted" : "border-dashed bg-muted hover:bg-accent",
        props.disabled && "pointer-events-none opacity-60",
        props.className,
      )}
    >
      <input
        id={props.id}
        accept={"image/*"}
        aria-label={`${props.value ? "Change" : "Upload"} ${props.name}`}
        className={"absolute inset-0 cursor-pointer opacity-0"}
        disabled={props.disabled}
        onChange={props.onChange}
        type={"file"}
      />
      {props.value && <ImageWrapper className={"size-full"} src={props.value} alt={props.name} />}
      <span
        aria-hidden={"true"}
        className={cn(
          "pointer-events-none flex items-center gap-1.5 text-sm font-medium",
          props.value
            ? "absolute right-2 bottom-2 rounded-md border bg-background px-2 py-1 text-xs"
            : "flex-col text-muted-foreground group-hover:text-accent-foreground",
        )}
      >
        {props.uploading ? (
          <Loader2Icon className={"size-4 animate-spin motion-reduce:animate-none"} />
        ) : (
          <ImagePlusIcon className={"size-4"} />
        )}
        {props.uploading ? "Uploading…" : props.value ? "Change" : `Upload ${props.name}`}
      </span>
    </label>
  );
}
