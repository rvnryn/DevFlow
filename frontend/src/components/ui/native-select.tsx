import * as React from "react"
import { cn } from "cn"

function NativeSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="native-select"
      className={cn(
        "h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-3 py-1 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 [&_option]:bg-popover [&_option]:text-popover-foreground",
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
}

export { NativeSelect }
