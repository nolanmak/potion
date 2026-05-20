import { Toaster as SonnerToaster } from 'sonner';

// Token-driven Toaster mount. Wraps sonner's <Toaster /> so the rest of the
// app can `import { Toaster } from '@/components/ui/toaster'` without knowing
// about sonner. Dark mode is intentionally out of scope (see #103) -- light
// theme only for now, sourced from the @theme tokens in src/index.css.
//
// `classNames` are kept intentionally minimal: just enough to map sonner's
// internal slots onto our Tailwind token utilities (`bg-bg`, `text-fg`,
// `border-border`, etc). Visual polish will be revisited once real toast
// consumers land.
export function Toaster() {
  return (
    <SonnerToaster
      theme="light"
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            'bg-bg text-fg border border-border rounded-md shadow-md font-sans',
          title: 'text-fg font-medium',
          description: 'text-muted-fg',
          actionButton:
            'bg-accent text-accent-fg rounded-sm px-2 py-1 text-xs font-medium',
          cancelButton:
            'bg-bg text-muted-fg border border-border rounded-sm px-2 py-1 text-xs',
          closeButton:
            'bg-bg text-muted-fg border border-border hover:text-fg',
          error: 'border-danger',
          success: 'border-success',
          warning: 'border-warning',
          info: 'border-border',
        },
      }}
    />
  );
}
