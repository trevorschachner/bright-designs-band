import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Page not found | Bright Designs',
  robots: { index: false, follow: true },
}

export default function NotFound() {
  return (
    <div className="plus-container py-32 flex items-center justify-center min-h-[60vh]">
      <div className="max-w-md w-full text-center">
        <h1 className="text-4xl font-heading font-bold mb-4">Page not found</h1>
        <p className="text-lg text-muted-foreground mb-8">
          That page isn&apos;t here. It may have moved, or the link may be old.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild size="lg">
            <Link href="/shows">Browse shows</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/">Home</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
