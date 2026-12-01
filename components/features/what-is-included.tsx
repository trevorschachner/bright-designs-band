/**
 * What a show purchase includes, and what we do separately. Only items the
 * site already offers; music and drill/visual are separate services.
 */
const included = [
  'Full score and individual parts (PDF)',
  'MusicXML files, so you can make edits',
  'MP3 recordings for your students to practice with',
  'MainStage file with the sound design and effects',
  'Show logo and artwork',
  "Director's guide with setup notes and performance tips",
]

const separately = [
  'Drill design (we connect you with a drill designer)',
  'Wind choreography videos',
  'Color guard choreography: flag, weapon and dance',
  'Prop and flag design',
]

export function WhatIsIncluded({ title = "What's Included" }: { title?: string } = {}) {
  return (
    <section aria-labelledby="included-heading" className="rounded-lg border bg-card p-6">
      <h2 id="included-heading" className="text-xl font-heading font-bold text-foreground mb-3">{title}</h2>
      <ul className="list-disc pl-5 space-y-1.5 text-sm text-foreground marker:text-muted-foreground">
        {included.map((item) => <li key={item}>{item}</li>)}
      </ul>
      <h3 className="mt-5 mb-2 text-sm font-semibold text-foreground">Available separately, on request</h3>
      <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground marker:text-muted-foreground">
        {separately.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </section>
  )
}
