import * as React from "react"
import { cn } from "cn"

function Progress({ value, className }: { value: number; className?: string }) {
  const safe = Math.max(0, Math.min(100, value || 0))
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)} aria-hidden="true">
      <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${safe}%` }} />
    </div>
  )
}

export { Progress }
