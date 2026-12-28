import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { showContactHref } from '@/lib/contact-link'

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
          {text.body} The price depends on how you buy, your band size and which services you need. {kind === 'show' ? 'Tell us what you\u2019re looking at' : 'Send us your build'} and we&apos;ll send a quote.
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
