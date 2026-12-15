"use client";

import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";

import type { ProjectStatus } from "@/lib/api";

type ProjectStatusPickerProps = {
  value: ProjectStatus;
  onChange: (status: ProjectStatus) => void;
  label: string;
  disabled?: boolean;
};

const statusOptions: Array<{
  value: ProjectStatus;
  label: string;
  description: string;
  tone: string;
  dot: string;
}> = [
  {
    value: "PLANNING",
    label: "Planning",
    description: "Work is being scoped",
    tone: "border-warning/25 bg-warning/10 text-warning",
    dot: "bg-warning",
  },
  {
    value: "ACTIVE",
    label: "Active",
    description: "Work is in progress",
    tone: "border-info/25 bg-info/10 text-info",
    dot: "bg-info",
  },
  {
    value: "COMPLETED",
    label: "Completed",
    description: "All planned work is finished",
    tone: "border-success/25 bg-success/10 text-success",
    dot: "bg-success",
  },
  {
    value: "ARCHIVED",
    label: "Archived",
    description: "Hidden from active projects",
    tone: "border-border bg-muted/60 text-muted-foreground",
    dot: "bg-muted-foreground",
  },
];

export function ProjectStatusPicker({ value, onChange, label, disabled = false }: ProjectStatusPickerProps) {
  const selectedStatus = statusOptions.find((status) => status.value === value) ?? statusOptions[0];

  return (
    <Select.Root
      value={value}
      onValueChange={(nextValue) => {
        if (typeof nextValue === "string") onChange(nextValue as ProjectStatus);
      }}
      disabled={disabled}
    >
      <Select.Trigger
        aria-label={label}
        className={`group inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 data-pressed:bg-muted disabled:pointer-events-none disabled:opacity-60 ${selectedStatus.tone}`}
      >
        <span className={`size-1.5 shrink-0 rounded-full ${selectedStatus.dot}`} aria-hidden="true" />
        <Select.Value>{selectedStatus.label}</Select.Value>
        <Select.Icon>
          <ChevronDown className="size-3.5 opacity-70 transition-transform group-data-[popup-open]:rotate-180" aria-hidden="true" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner className="z-[70] outline-none" sideOffset={6} align="start">
          <Select.Popup className="min-w-60 origin-[var(--transform-origin)] rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl shadow-black/25 outline-none transition-[opacity,transform] duration-100 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0">
            <Select.List className="space-y-0.5">
              {statusOptions.map((status) => (
                <Select.Item
                  key={status.value}
                  value={status.value}
                  className="grid cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-2.5 rounded-lg px-2.5 py-2 text-left outline-none transition-colors data-highlighted:bg-muted/80 data-highlighted:text-foreground"
                >
                  <span className={`mt-0.5 size-2 rounded-full ${status.dot}`} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">{status.label}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{status.description}</span>
                  </span>
                  <Select.ItemIndicator>
                    <Check className="size-4 text-primary" aria-hidden="true" />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
