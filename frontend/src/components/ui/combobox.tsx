import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export interface ComboboxProps {
  options: { value: string; label: string }[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
  emptyText?: string;
  contentClassName?: string;
}

export function Combobox({
  options,
  value,
  onValueChange,
  placeholder,
  searchPlaceholder = "Search...",
  className,
  emptyText = "No results found.",
  contentClassName,
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");

  // Pre-filter and limit options to improve performance on large datasets (e.g. 1000+ cities)
  const filteredOptions = React.useMemo(() => {
    if (!search) return options.slice(0, 100);
    const lower = search.toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(lower)).slice(0, 100);
  }, [options, search]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          role="combobox"
          aria-expanded={open}
          className={cn(
            "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
        >
          <span className="truncate">
            {value
              ? options.find((opt) => opt.value === value)?.label || placeholder
              : placeholder}
          </span>
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      {/* Forced side="bottom" prevents it from popping upwards over the search input, avoiding weird UI */}
      <PopoverContent className={cn("w-[220px] p-0 border-border shadow-md", contentClassName)} align="start" side="bottom" sideOffset={4}>
        <Command shouldFilter={false} className="w-full border-none overflow-hidden">
          <CommandInput 
            placeholder={searchPlaceholder} 
            value={search}
            onValueChange={setSearch}
            className="border-none focus:ring-0" 
          />
          <CommandList className="max-h-[250px] overflow-y-auto overflow-x-hidden">
            <CommandEmpty>{emptyText}</CommandEmpty>
            <CommandGroup className="p-1">
              {filteredOptions.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.label} // use label for cmdk internal filtering
                  onSelect={() => {
                    onValueChange(option.value);
                    setOpen(false);
                  }}
                  className="rounded-sm cursor-pointer"
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === option.value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {option.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
