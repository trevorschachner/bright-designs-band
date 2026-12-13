/**
 * The top of /llms.txt and /llms-full.txt: who Bright Designs is, what we
 * offer and how buying a show works, in plain text for AI assistants. The
 * catalog sections below it are generated (lib/seo/llms.ts).
 *
 * The company description and the service list come from lib/content/brand.ts
 * and lib/content/services.ts, so this file says what the site says.
 *
 * Business rule: never list a price. Pricing is quoted per program.
 */

import { brand, serviceGroups } from '@/lib/content/brand'
import { team } from '@/lib/data/team'

const serviceLines = (siteUrl: string) =>
  serviceGroups
    .map((group) =>
      [
        `### ${group.name}`,
        '',
        ...group.services.map(
          (service) => `- [${service.name}](${siteUrl}/services#${service.id}): ${service.description}`,
        ),
      ].join('\n'),
    )
    .join('\n\n')

const teamLines = team.map((member) => `- ${member.name}: ${member.role.replace(/\s*·\s*/g, ', ')}. ${member.tagline}`).join('\n')

export const llmsHeader = (siteUrl: string) => `# ${brand.name}

> ${brand.category} for competitive high school marching bands. ${brand.oneLine} Based in ${brand.location}, working with bands across the United States.

${brand.long.join('\n\n')}

## Who we work with

- Competitive high school marching bands, from small bands to large programs, in state circuits and Bands of America
- Indoor winds ensembles and winter guards
- Most of the bands we write for are in South Carolina, Georgia and North Carolina. We also write for bands in Colorado, Arkansas, Alabama, Texas and Kansas, and work with any band in the country by video call.

## Services

${serviceLines(siteUrl)}

## Buying a show from the catalog

- Every show and every arrangement on the site is for sale. Directors often call these box shows or stock shows.
- A catalog show includes the wind book, the percussion book and the sound design. You receive scores, parts, MP3s and XML files.
- Drill is not part of a catalog show. We write drill new for the band that buys it, as a separate service.
- We reserve a show for one band in its circuit for the season.
- A director can also pick movements from different shows and we rework them into one show, with a new movement or two if the show needs it.
- Pricing is quoted per program; contact us. Music licensing goes through the rights holder and is usually paid by the school.

## How we work

- ${brand.timeliness}
- Music is delivered before summer and drill before Labor Day.
- The people on the calls are the people writing the show.
- We like working with a band for several seasons, because we write better for students we have heard play.

## Team

${teamLines}

## Key pages

- [Show catalog](${siteUrl}/shows): every show, with audio for each movement
- [Arrangements](${siteUrl}/arrangements): single movements and arrangements
- [Services](${siteUrl}/services): every service, the design process and the season schedule
- [About](${siteUrl}/about): the team and the bands we work with
- [Design process](${siteUrl}/process): the steps from first call to rehearsal adjustments
- [FAQ](${siteUrl}/faqs): timelines, licensing, exclusivity and what is included
- [Blog](${siteUrl}/blog): articles and case studies for band directors
- [Contact](${siteUrl}/contact): ask about a show or request a call

## Contact

- Website: ${siteUrl}
- Email: ${brand.email}
`
