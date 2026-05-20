/**
 * Textarea — multi-line companion to `<Input>`.
 *
 * Mirrors Input's border/ring/disabled treatment so forms feel cohesive;
 * the only differences are a `min-h-[80px]` floor and vertical-only resize.
 */
import { forwardRef } from 'react'
import type { TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          'flex min-h-[80px] w-full resize-y rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg shadow-sm transition-colors',
          'placeholder:text-muted-fg',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
          'disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        {...props}
      />
    )
  }
)
Textarea.displayName = 'Textarea'

export { Textarea }
