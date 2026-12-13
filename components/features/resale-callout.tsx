import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { arrangementContactHref, contactHref, showContactHref } from '@/lib/contact-link'

/**
 * Every show and every arrangement on the site is for sale, priced by
 * conversation. The words match /services: a full show as written (full show
 * resale), or build your own show from movements in our library, with a new
 * movement or two written if the show needs it. No prices and no reply times.
 */
type ResaleCalloutProps =
  | { kind: 'show' | 'arrangement'; title: string; className?: string }
  | { kind: 'catalog'; title?: never; className?: string }

const copy = {
  show: {
    heading: 'Buy this show or build your own',
    body: 'Every show here is for sale. Take this one as written, with its wind book, percussion book and sound design. Or pick movements from it and from other shows in our library, and we make them one show for your band. We can write a new movement or two if the show needs it.',
    cta: 'Ask about this show',
  },
  arrangement: {
    heading: 'Build your own show',
    body: 'Every arrangement here is available on its own. Pick it and movements from other shows in our library, and we make them one show for your band. We can write a new movement or two if the show needs it.',
    cta: 'Ask about this arrangement',
  },
  catalog: {
    heading: 'Build your own show',
    body: 'Every arrangement here is available. Pick movements from different shows in our library and we make them one show for your band. We can write a new movement or two if the show needs it.',
    cta: 'Contact us',
  },
} as const

export function ResaleCallout({ kind, title, className }: ResaleCalloutProps) {
  const text = copy[kind]
  const href =
    kind === 'show'
      ? showContactHref(title)
      : kind === 'arrangement'
        ? arrangementContactHref(title)
        : contactHref('Build your own show')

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
          {text.body} The price depends on how you buy, your band size and which services you need. Tell us
          what you&apos;re looking at and we&apos;ll send a quote.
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
