"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Slider as SliderPrimitive } from "radix-ui"
import { cva, type VariantProps } from "class-variance-authority"

// Styled after the MUI slider the app used before: 4px rail, solid filled
// thumb with a soft halo on hover/focus that grows while dragging.
const sliderVariants = cva("", {
  variants: {
    variant: {
      // Accent colour (seek bars).
      default:
        "[--slider-fill:var(--primary)] [--slider-halo:color-mix(in_oklab,var(--primary)_22%,transparent)]",
      // White, for secondary controls such as volume.
      contrast:
        "[--slider-fill:var(--color-white)] [--slider-halo:rgb(255_255_255/0.2)]",
    },
    thumb: {
      always: "",
      // Thumb fades in only while the slider is hovered, focused or dragged.
      hover:
        "[&_[data-slot=slider-thumb]]:opacity-0 hover:[&_[data-slot=slider-thumb]]:opacity-100 [&_[data-slot=slider-thumb]:focus-visible]:opacity-100 [&_[data-slot=slider-thumb]:active]:opacity-100",
    },
  },
  defaultVariants: { variant: "default", thumb: "always" },
})

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  variant,
  thumb,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root> &
  VariantProps<typeof sliderVariants>) {
  const _values = React.useMemo(
    () =>
      Array.isArray(value)
        ? value
        : Array.isArray(defaultValue)
          ? defaultValue
          : [min, max],
    [value, defaultValue, min, max]
  )

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      data-variant={variant ?? "default"}
      className={cn(
        "relative flex w-full cursor-pointer touch-none items-center select-none data-disabled:cursor-default data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col",
        sliderVariants({ variant, thumb }),
        className
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="relative grow overflow-hidden rounded-full bg-white/25 data-horizontal:h-1 data-horizontal:w-full data-vertical:h-full data-vertical:w-1"
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className="absolute bg-(--slider-fill) select-none data-horizontal:h-full data-vertical:w-full"
        />
      </SliderPrimitive.Track>
      {Array.from({ length: _values.length }, (_, index) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          key={index}
          className="relative block size-3.5 shrink-0 rounded-full bg-(--slider-fill) shadow-[0_1px_4px_rgb(0_0_0/0.4)] ring-(--slider-halo) transition-[opacity,width,height,box-shadow] duration-100 ease-in-out select-none after:absolute after:-inset-2 hover:ring-[6px] focus-visible:ring-[6px] focus-visible:outline-hidden active:size-5 active:ring-8 disabled:pointer-events-none disabled:opacity-50"
        />
      ))}
    </SliderPrimitive.Root>
  )
}

export { Slider }
