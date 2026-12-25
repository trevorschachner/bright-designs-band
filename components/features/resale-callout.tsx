import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { showContactHref } from '@/lib/contact-link'

/**
 * Every show and every arrangement on the site is for sale, priced by
 * conversation. Three ways to buy: the full show as-is, build your own from
 * existing arrangements, or partial custom (new pieces plus existing ones).
 */
type ResaleCalloutProps =
  | { kind: 'show' | 'arrangement'; title: string; className?: string }
  | { kind: 'catalog'; title?: never; className?: string }

const copy = {
  show: {
    heading: 'Like this show? Use it as-is, swap parts, or mix in new music.',
    body: 'Every show here is available. Take it as written, trade a movement for an arrangement from another show, or have us write a few new pieces around the parts you like.',
    cta: 'Ask about this show',
  },
  arrangement: {
    heading: 'Build your own show',
    body: 'Every arrangement here is available on its own. Add it to your show, combine it with arrangements from other shows, and name any new music you want us to write.',
    cta: 'Open the show builder',
  },
  catalog: {
    heading: 'Build your own show',
    body: 'Every arrangement here is available. Add the ones you like to your show, ask for changes to any of them, and name any new music you want us to write.',
    cta: 'Open the show builder',
  },
} as const

export function ResaleCallout({ kind, title, className }: ResaleCalloutProps) {
  const text = copy[kind]
  // Build-your-own starts in the builder (/build); a whole show still starts with a question.
  const href = kind === 'show' ? showContactHref(title) : '/build'

  return (
    <div
      className={cn(
        'rounded-lg border border-action/40 bg-action/5 shadow-sm p-6 flex flex-col md:flex-row md:items-center gap-4 md:gap-6',
        className
      )}
    >
      <div className="flex-1">
        <h2 className="text-xl font-heading font-bold text-foreground mb-1">{text.heading}</h2>
        <p className="text-sm text-muted-foreground">
          {text.body} The price depends on how you buy, your band size and which services you need. {kind === 'show' ? 'Tell us what you\u2019re looking at' : 'Send us your build'} and we&apos;ll send a quote within 24 hours.
        </p>
      </div>
      <Button asChild className="shrink-0">
        <Link href={href}>
          {text.cta}
        </Link>
      </Button>
    </div>
  )
}
