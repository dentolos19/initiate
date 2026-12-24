import { XIcon } from "lucide-react";
import {
  type ComponentProps,
  createContext,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Command, CommandInput, CommandItem, CommandList } from "#/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover";
import { cn } from "#/lib/utils";

const TagsWidthContext = createContext<number | undefined>(undefined);

/** A field that holds several tags. Its list opens as wide as the field. */
export const Tags = ({ children }: { children: ReactNode }) => {
  const [width, setWidth] = useState<number>();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const resizeObserver = new ResizeObserver((entries) => setWidth(entries[0].contentRect.width));
    resizeObserver.observe(ref.current);
    return () => resizeObserver.disconnect();
  }, []);

  return (
    <TagsWidthContext value={width}>
      <Popover>
        <div className="relative w-full" ref={ref}>
          {children}
        </div>
      </Popover>
    </TagsWidthContext>
  );
};

export const TagsTrigger = ({ className, children, ...props }: ComponentProps<typeof Button>) => (
  <PopoverTrigger asChild>
    <Button
      className={cn("h-auto w-full justify-between p-2", className)}
      aria-label="Tags"
      role="combobox"
      variant="outline"
      {...props}
    >
      <div className="flex flex-wrap items-center gap-1">
        {children}
        <span className="px-2 py-px text-muted-foreground">Select a tag…</span>
      </div>
    </Button>
  </PopoverTrigger>
);

export const TagsValue = ({
  className,
  children,
  onRemove,
  ...props
}: ComponentProps<typeof Badge> & { onRemove?: () => void }) => {
  const handleRemove = (event: MouseEvent | KeyboardEvent) => {
    event.preventDefault();
    event.stopPropagation();
    onRemove?.();
  };
  return (
    <Badge className={cn("flex items-center gap-2", className)} {...props}>
      {children}
      {onRemove && (
        <span
          aria-label={`Remove ${children}`}
          className="cursor-pointer rounded-sm hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          role="button"
          tabIndex={0}
          onClick={handleRemove}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") handleRemove(event);
          }}
        >
          <XIcon size={12} />
        </span>
      )}
    </Badge>
  );
};

export const TagsContent = ({ className, children, ...props }: ComponentProps<typeof PopoverContent>) => {
  const width = useContext(TagsWidthContext);
  return (
    <PopoverContent className={cn("p-0", className)} style={{ width }} {...props}>
      <Command>{children}</Command>
    </PopoverContent>
  );
};

export const TagsInput = ({ className, ...props }: ComponentProps<typeof CommandInput>) => (
  <CommandInput className={cn("h-9", className)} {...props} />
);

export const TagsList = ({ className, ...props }: ComponentProps<typeof CommandList>) => (
  <CommandList className={cn("max-h-[200px]", className)} {...props} />
);

export const TagsItem = ({ className, ...props }: ComponentProps<typeof CommandItem>) => (
  <CommandItem className={cn("cursor-pointer items-center justify-between", className)} {...props} />
);
