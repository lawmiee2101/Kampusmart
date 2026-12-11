"use client"

// Slider: a draggable bar for picking a number range (e.g. the price range filter).
// A ready-made shadcn/ui component, styled with Tailwind to match KampusMart.

import * as React from "react"
import { Slider as SliderPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

// A draggable slider. Pass two values (e.g. [min, max]) to get two handles.
function Slider({ className, defaultValue, value, min = 0, max = 100, ...props }: React.ComponentProps<typeof SliderPrimitive.Root>) {
  const thumbs = React.useMemo(
    () => (Array.isArray(value) ? value : Array.isArray(defaultValue) ? defaultValue : [min, max]),
    [value, defaultValue, min, max]
  )

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      className={cn("relative flex w-full touch-none items-center select-none data-disabled:opacity-50", className)}
      {...props}
    >
      <SliderPrimitive.Track data-slot="slider-track" className="relative h-2 w-full grow overflow-hidden rounded-full bg-muted">
        <SliderPrimitive.Range data-slot="slider-range" className="absolute h-full bg-gradient-to-r from-primary to-lagoon" />
      </SliderPrimitive.Track>
      {thumbs.map((_, i) => (
        <SliderPrimitive.Thumb
          key={i}
          data-slot="slider-thumb"
          aria-label={thumbs.length === 2 ? (i === 0 ? "Minimum" : "Maximum") : undefined}
          className="block size-5 shrink-0 rounded-full border-2 border-primary bg-background shadow-md transition-[transform,box-shadow] hover:scale-110 hover:ring-4 hover:ring-primary/15 focus-visible:scale-110 focus-visible:ring-4 focus-visible:ring-primary/25 focus-visible:outline-none active:scale-125"
        />
      ))}
    </SliderPrimitive.Root>
  )
}

export { Slider }
