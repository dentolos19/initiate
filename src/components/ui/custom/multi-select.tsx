import { CheckIcon, PlusIcon, XIcon } from "lucide-react";
import * as React from "react";

import { Button } from "#/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "#/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover";
import { cn } from "#/lib/utils";

type Option = { icon?: React.ComponentType<{ className?: string }>; label: string; value: string };

/** Picks several options from a searchable list. A value that is no longer an option still shows, so it can be removed. */
export function MultiSelect({
  disabled,
  onValueChange,
  options,
  placeholder = "Add",
  value,
  ...props
}: Omit<React.ComponentProps<"button">, "value"> & {
  onValueChange: (value: string[]) => void;
  options: Option[];
  placeholder?: string;
  value: string[];
}) {
  const toggle = (item: string) =>
    onValueChange(value.includes(item) ? value.filter((current) => current !== item) : [...value, item]);

  return (
    <div className={"flex flex-wrap items-center gap-2"}>
      {value.map((item) => {
        const option = options.find((current) => current.value === item);
        const label = option?.label ?? item;
        return (
          <span
            key={item}
            className={"inline-flex h-9 items-center rounded-md border pl-3 text-sm pointer-coarse:h-11"}
          >
            {option?.icon && <option.icon className={"mr-2 size-4 text-muted-foreground"} />}
            {label}
            <button
              aria-label={`Remove ${label}`}
              className={
                "ml-1 grid h-full w-8 place-items-center rounded-r-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 pointer-coarse:w-11"
              }
              disabled={disabled}
              type={"button"}
              onClick={() => toggle(item)}
            >
              <XIcon className={"size-4"} />
            </button>
          </span>
        );
      })}
      <Popover>
        <PopoverTrigger asChild>
          <Button {...props} disabled={disabled} type={"button"} variant={"outline"}>
            <PlusIcon />
            {placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent align={"start"} className={"w-72 p-0"}>
          <Command>
            <CommandInput placeholder={"Search…"} />
            <CommandList>
              <CommandEmpty>Nothing matches.</CommandEmpty>
              <CommandGroup>
                {options.map((option) => {
                  const selected = value.includes(option.value);
                  return (
                    <CommandItem
                      key={option.value}
                      className={"pointer-coarse:min-h-11"}
                      value={option.label}
                      onSelect={() => toggle(option.value)}
                    >
                      {option.icon && <option.icon className={"text-muted-foreground"} />}
                      <span className={"flex-1"}>{option.label}</span>
                      <CheckIcon aria-hidden={"true"} className={cn("text-primary", !selected && "invisible")} />
                      {selected && <span className={"sr-only"}>, selected</span>}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
