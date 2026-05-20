/**
 * Button — shadcn-style primitive.
 *
 * Variants drive color/border treatment, sizes drive padding + text size.
 * Every color reference uses design tokens (`bg-accent`, `text-fg`, etc.) so
 * a theme swap in `src/index.css` propagates without touching components.
 *
 * `asChild` lets callers swap the rendered element via `@radix-ui/react-slot`
 * (e.g. `<Button asChild><Link to="/x">go</Link></Button>`).
 */
/* eslint-disable react-refresh/only-export-components --
   `buttonVariants` is co-located with `Button` (shadcn convention) so
   callers can apply button styling to non-button elements. The react-refresh
   rule warns about mixed exports, but a constants-only sibling file would
   exceed this lane's allowed file list. */
import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/cn'

const buttonVariants = cva(
  // base: layout, typography, focus ring, disabled state — variant-agnostic
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap',
    'rounded-md font-medium transition-colors',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
    'disabled:pointer-events-none disabled:opacity-50',
  ].join(' '),
  {
    variants: {
      variant: {
        default:
          'bg-accent text-accent-fg shadow-sm hover:opacity-90 active:opacity-80',
        secondary:
          'bg-border/60 text-fg hover:bg-border active:bg-border/80',
        ghost:
          'bg-transparent text-fg hover:bg-border/60 active:bg-border',
        destructive:
          'bg-danger text-accent-fg shadow-sm hover:opacity-90 active:opacity-80',
        outline:
          'border border-border bg-bg text-fg hover:bg-border/40 active:bg-border/60',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-9 px-4 text-sm',
        lg: 'h-10 px-6 text-base',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Render as the immediate child element (forwards all props to it). */
  asChild?: boolean
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        ref={ref}
        // Default to `type="button"` so a stray Button in a <form> doesn't
        // accidentally submit — callers can override with `type="submit"`.
        type={asChild ? undefined : (type ?? 'button')}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'

export { Button, buttonVariants }
