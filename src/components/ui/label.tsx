/**
 * Label — thin wrapper around `@radix-ui/react-label`.
 *
 * Radix handles the `htmlFor` -> click-to-focus behavior; we only add
 * token-driven typography (small, medium-weight, slightly muted) and the
 * standard disabled-peer treatment used by shadcn forms.
 */
import { forwardRef } from 'react'
import type { ComponentPropsWithoutRef, ElementRef } from 'react'
import * as LabelPrimitive from '@radix-ui/react-label'
import { cn } from '@/lib/cn'

type LabelProps = ComponentPropsWithoutRef<typeof LabelPrimitive.Root>

const Label = forwardRef<ElementRef<typeof LabelPrimitive.Root>, LabelProps>(
  ({ className, ...props }, ref) => (
    <LabelPrimitive.Root
      ref={ref}
      className={cn(
        'text-sm font-medium leading-none text-muted-fg',
        'peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
        className
      )}
      {...props}
    />
  )
)
Label.displayName = LabelPrimitive.Root.displayName

export { Label }
