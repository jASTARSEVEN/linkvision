import * as React from "react"
import * as SwitchPrimitives from "@radix-ui/react-switch"

import { cn } from "@/lib/utils"

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    className={cn(
      "peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input",
      className
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb
      className={cn(
        "pointer-events-none block h-5 w-5 rounded-full bg-gradient-to-br from-white to-gray-100 dark:from-gray-200 dark:to-gray-300 shadow-xl ring-0 transition-all duration-300 data-[state=checked]:translate-x-5 data-[state=checked]:shadow-emerald-400/50 dark:data-[state=checked]:shadow-emerald-300/60 data-[state=checked]:ring-2 data-[state=checked]:ring-emerald-300 dark:data-[state=checked]:ring-emerald-400 data-[state=unchecked]:translate-x-0 data-[state=unchecked]:shadow-gray-400/50 dark:data-[state=unchecked]:shadow-gray-500/60"
      )}
    />
  </SwitchPrimitives.Root>
))
Switch.displayName = SwitchPrimitives.Root.displayName

export { Switch }
