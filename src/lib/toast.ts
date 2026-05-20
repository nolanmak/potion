// Ergonomic re-export so consumers don't need to know about sonner directly.
// Usage:
//   import { toast } from '@/lib/toast';
//   toast('Saved');
//   toast.success('Document shared');
//   toast.error('Could not copy link');
//
// If we ever swap sonner for something else, this is the single seam to
// update -- callers don't change.
export { toast } from 'sonner';
export type { ExternalToast } from 'sonner';
