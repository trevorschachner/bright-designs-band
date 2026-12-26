'use client'

import Link from 'next/link'
import { Check, ListPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { hasArrangement, isFull } from '@/lib/build/cart'
import type { BuildArrangement } from '@/lib/build/types'
import { cartActions, useCart } from '@/lib/build/use-cart'

/**
 * "Use this whole show": adds every part of a show to the builder as its own
 * line, in show order, so the director can then swap a movement or ask for a
 * change on one. Once they are all in, the button links to the build.
 */
export function UseWholeShowButton({
  show,
  parts,
  source,
  className,
}: {
  show: { id: number; title: string }
  parts: BuildArrangement[]
  source: string
  className?: string
}) {
  const cart = useCart()
  if (parts.length === 0) return null
  const allIn = parts.every((part) => hasArrangement(cart, part.id))

  if (allIn) {
    return (
      <Button variant="secondary" asChild className={className}>
        <Link href="/build">
          <Check aria-hidden="true" />
          In your show: open the builder
        </Link>
      </Button>
    )
  }

  return (
    <Button
      type="button"
      variant="outline"
      className={className}
      disabled={isFull(cart)}
      onClick={() => cartActions.addShow(show, parts, source)}
    >
      <ListPlus aria-hidden="true" />
      Use this whole show
    </Button>
  )
}
