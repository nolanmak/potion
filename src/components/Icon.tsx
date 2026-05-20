/**
 * Icon — thin wrapper around `lucide-react` so every component renders icons
 * the same way (consistent stroke, sizing, and color inheritance).
 *
 * Two usage modes:
 *
 *   1. Ergonomic (lookup by name — accepts kebab-case or PascalCase):
 *      ```tsx
 *      import Icon from '@/components/Icon'
 *      <Icon name="plus" />
 *      <Icon name="chevron-down" size={20} className="text-muted-fg" />
 *      ```
 *
 *   2. Tree-shaking friendly (pass the icon component directly):
 *      ```tsx
 *      import { Plus } from 'lucide-react'
 *      import Icon from '@/components/Icon'
 *      <Icon as={Plus} />
 *      ```
 *
 * Prefer the `as` form in hot paths — webpack/vite can drop unused icons.
 * The `name` form pulls the full lucide-react namespace, so use it sparingly
 * or where the icon is decided at runtime.
 */
import { createElement } from 'react'
import * as LucideIcons from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

type IconProps = {
  size?: number
  className?: string
} & (
  | { name: string; as?: never }
  | { as: LucideIcon; name?: never }
)

/** Convert `chevron-down` or `chevronDown` or `ChevronDown` -> `ChevronDown`. */
function toPascalCase(name: string): string {
  return name
    .split(/[-_\s]+/)
    .map((segment) => (segment ? segment[0].toUpperCase() + segment.slice(1) : ''))
    .join('')
}

function resolveByName(name: string): LucideIcon | undefined {
  const pascal = toPascalCase(name)
  const map = LucideIcons as unknown as Record<string, LucideIcon | undefined>
  return map[pascal]
}

export default function Icon({ name, as, size = 16, className }: IconProps) {
  const Component: LucideIcon | undefined =
    as ?? (name ? resolveByName(name) : undefined)

  if (!Component) {
    if (import.meta.env?.DEV) {
      console.warn(`[Icon] Unknown lucide icon name: "${name}"`)
    }
    return null
  }

  return createElement(Component, {
    size,
    className,
    'aria-hidden': true,
  })
}

export type { IconProps }
