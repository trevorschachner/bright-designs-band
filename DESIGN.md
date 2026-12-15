# Bright Designs design system

Dated 2026-12-12. /services is the reference: when a page and this file disagree, match /services and fix this file. Two tests enforce the checkable rules: `lib/__tests__/design-rules.test.ts` (banned classes) and `lib/__tests__/token-contrast.test.ts` (contrast of every pair below).

## Mode

- The public site persuades band directors. It is a white page with Midnight "voice" panels (testimonials, the closing band). Motion keeps time like a band: on a count, or not at all.
- Light only. There are no dark tokens and no theme toggle, and `dark:` classes never apply.
- Brand: student-centered marching band design. The hero line is "Student centered marching band design." The tagline is "Give your students a show they deserve to perform." Keep both word for word.

## Palette (brand file, do not change)

Clear Sky #45D4FF · Midnight #1A244D · Electric Yellow #FFD230 · Turf #0C3825 · Lampshade #F2E9D0 · Metal #474747 · Charcoal #242323. There are two derived shades: `brand-sky-deep` #0784B5, which is sky for text on white, and `brand-midnight-raised` #2B3870, which is a raised surface on Midnight.

## Colour roles

Use role tokens, never Tailwind's palette (`gray-*`, `blue-*`, …) or hex in class names.

| Role | Token / class | Use | Contrast |
|---|---|---|---|
| Page | `bg-background` (white) | everything | — |
| Text | `text-foreground` (Charcoal) | body, headings | 15.6:1 |
| Muted text | `text-muted-foreground` | secondary lines, on white or the band only | 5.1:1 white, 4.8:1 band |
| Band | `bg-muted/30` (Lampshade 30%) | alternating sections | — |
| Headings, alt | `text-brand-midnight` | headings, links in lists | 15.0:1 |
| Action | `bg-action` + `text-action-foreground` | filled buttons, play buttons, selected chips, progress | 10.4:1 |
| Inverse | `bg-brand-midnight` / `bg-secondary` | at most 2 panels a page | white 15.0:1, `white/80` 10.0:1, `white/70` 8.0:1 |
| Raised on Midnight | `bg-brand-midnight-raised` | tiles and image placeholders inside a Midnight panel | white 11.0:1, `white/80` 7.7:1 |
| Lampshade panel | `bg-brand-lampshade` with `text-brand-midnight`; secondary lines in `text-brand-midnight/80` | a full Lampshade panel (blog). `text-muted-foreground` is 4.2:1 here, so don't use it | 12.4:1, 7.0:1 |
| Accent on Midnight | `text-brand-sky`, `text-brand-electric` | highlighted words, small labels on Midnight only | 8.6:1, 10.3:1 |
| Accent on white | `text-brand-sky-deep` | the highlighted words in a heading ≥24px only | 4.2:1 (large text) |
| Focus | `ring-ring` (Midnight), `ring-white` on Midnight | every focusable element | 15:1 |
| Status | `text-destructive`, `text-success` (Turf), on their `/10` tint | only where a status is shown | 6.5:1 / 13.3:1 |

Rules:
- **Yellow is a fill.** Never use `text-`, `ring-`, `fill-` or `stroke-` with `action`, `primary` or `brand-electric` on a light background (1.45:1). Clear Sky is the same on white (1.73:1).
- One filled yellow button per screen. Every other action is `outline` or `link`.
- `primary` is a deprecated alias of `action`, kept for admin. Don't use it in new code.

## Type

- Poppins only (`font-sans`, `font-heading`). Body is 16px/1.6 at weight 400.
- Scale: 12 · 14 · 15 (card lead) · 16 · 17/18 (section intro) · 18/21 (hero lead) · 20 · 24. Headings use the constants in `components/layout`: `H1_DISPLAY` (44–96px), `H1_TITLE` (36–64px), `H2` (34–56px), `H3` (24–32px). The `plus-*` type classes remain for the pages not yet moved (legal, giveaway, admin).
- Headings are 600–700 with `tracking-tight`, in Charcoal or Midnight.
- Nothing under 12px. No tracked-caps eyebrows: labels and buttons are in sentence case.

## Space and layout

- One wrap: `WRAP` (`mx-auto max-w-[1240px] px-5 md:px-8`, in `components/layout/section-head`). The catalog's full-width filter layout uses `container`.
- A page opens with `PageHero`: a left-aligned display `h1` in Midnight, a lead paragraph under it, optional buttons at the right. Long titles (articles, collections) use `size="title"`.
- A section opens with `SectionHead`: the `h2` on the left, a short intro on the right, and a rule under it (`rule`) unless the content starts with its own. Sections are `pt-[88px] md:pt-32`.
- Several short sections listed down a page (FAQ categories, blog lists, a collection's notes) use `SectionRow`: a rule, the heading on the left, the content on the right.
- Copy lives in `lib/content/<page>.ts`; the page file is layout only. Every page ends with the site-wide `CTASection`, never its own contact block.
- Midnight panels are inset with `mx-2 md:mx-4 rounded-3xl`.
- Measure: prose `max-w-3xl`, and 16–18px text at 60–75ch.

## Shape and depth

- Card: `rounded-lg` (8px), a 1px border and `shadow-sm`. Hover is `hover:shadow-md`/`lg` through `transition-shadow`, with no lift and no image zoom.
- Button: `rounded-md` (6px), 40px tall (44px at `lg`), 14px/500.
- Pills (`rounded-full`) are only for chips and round icon buttons.
- No coloured stripes (`border-l-4`, `border-t-4`), no glows or blur blobs, no gradient fills or gradient text.

## Components (one of each)

- `Button` (`components/ui/button`): `default` = yellow fill, `outline`, `ghost`, `secondary` = Midnight, `link` = Charcoal text with a yellow underline. Don't restyle the default's colours.
- `Card` (`components/ui/card`).
- `PageHero` (`components/layout/page-hero`): every page's opening. The catalog keeps its compact `ShowCatalogHero` so the first row of shows starts on the first screen.
- `SectionHead`, `SectionRow` (`components/layout/section-head`) and `Breadcrumbs` (`components/layout/breadcrumbs`).
- `ShowCard` (`components/features/shows/ShowCard`): use `featured` on the homepage and the default in the catalog. `ShowListView` is the list view.
- `CTASection` (closing band) and `Testimonials` (the Midnight voice panel).
- Add to this list before adding a second version of anything here.

## Motion

- Interaction transitions run 150–300ms on colour, shadow, opacity or transform. Name the property; never `transition-all`. No `ease-in`.
- Hover styles apply only on devices that can hover (`future.hoverOnlyWhenSupported`).
- Decorative loops (free-show page, waveform) run in multiples of `--count: 500ms` and sit behind `prefers-reduced-motion: no-preference` with a static fallback.
- No scroll reveals, no load choreography, no animation library.

## Copy

- First person ("we"), plain and specific. Use facts over adjectives, and nothing that isn't true and confirmed.
- The selling point is that we're on time and we answer. Keep Trevor's line in the closing band: "We pride ourselves on our timeliness and responsiveness. You don't have to worry about another designer ghosting you."
- Music and drill are separate services.
- Buttons say where they go ("View our shows", "Contact us", "Ask about this show"). An arrow appears only on the in-card "View show".
- Banned: virtue words (crafted, passion, honest), slogans as headings, "Learn more"/"Explore"/"Discover", two-fragment headlines, and emoji as icons.

## Pending

- Delete the `primary` alias (move admin to `action`). Nothing on the public site uses it any more.

Done with the about and services redesigns: `.frame-card` and `components/ui/spotlight-card.tsx` are deleted, `app/about` and `app/services` are scanned by `design-rules.test.ts`, and the redesigned pages use role tokens in place of hex. The team directory uses real portraits and expandable bios. Services compares the three music options with linked catalog art.
