import type { Metadata } from 'next'
import { Builder } from '@/components/features/build/Builder'
import { generateMetadata as seo } from '@/lib/seo/metadata'

/**
 * The show builder (#84). The page itself is static; the build lives in the
 * visitor's browser (lib/build/cart.ts). Not indexed: it is a tool, and the
 * collections and show pages are the entry points.
 */
export const metadata: Metadata = seo({
  title: 'Build Your Own Marching Band Show | Bright Designs',
  description:
    'Pick movements from any Bright Designs show, ask for changes, add new music, and send it to us for a quote within 24 hours.',
  path: '/build',
  noindex: true,
})

export default function BuildPage() {
  return <Builder />
}
