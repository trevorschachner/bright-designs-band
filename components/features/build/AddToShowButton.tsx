'use client'

import { Check, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { hasArrangement, isFull } from '@/lib/build/cart'
import type { BuildArrangement } from '@/lib/build/types'
import { cartActions, useCart } from '@/lib/build/use-cart'
import { cn } from '@/lib/utils'

/**
 * "Add to show" for one catalog arrangement: puts it in the builder's cart
 * (lib/build/cart.ts), and takes it back out on a second press. The header
 * shows the count. `source` names where the button sits, for analytics.
 *
 * `icon` is the 44px square for tight rows (phones); `button` is the labelled one.
 */
export function AddToShowButton({
  arrangement,
  source,
  variant = 'button',
  className,
}: {
  arrangement: BuildArrangement
  source: string
  variant?: 'button' | 'icon'
  className?: string
}) {
  const cart = useCart()
  const added = hasArrangement(cart, arrangement.id)
  const full = !added && isFull(cart)
  const onClick = () =>
    added ? cartActions.remove(`a:${arrangement.id}`) : cartActions.addArrangement(arrangement, source)
  const label = added
    ? `Remove ${arrangement.title} from your show`
    : full
      ? 'Your show is full'
      : `Add ${arrangement.title} to your show`

  if (variant === 'icon') {
    return (
      <Button
        type="button"
        variant={added ? 'secondary' : 'outline'}
        size="icon"
        className={cn('h-11 w-11 shrink-0', className)}
        onClick={onClick}
        disabled={full}
        aria-label={label}
        aria-pressed={added}
        title={added ? 'In your show' : 'Add to show'}
      >
        {added ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
      </Button>
    )
  }

  return (
    <Button
      type="button"
      variant={added ? 'secondary' : 'outline'}
      size="sm"
      className={cn('shrink-0', className)}
      onClick={onClick}
      disabled={full}
      aria-label={label}
      aria-pressed={added}
    >
      {added ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
      {added ? 'In your show' : full ? 'Show is full' : 'Add to show'}
    </Button>
  )
}
