import { and, asc, eq, lt, or, sql, type SQL } from 'drizzle-orm'
import { db } from '@/lib/database'
import { arrangements, perusalScoreCapHits, perusalScoreViews, showArrangements, shows } from '@/lib/database/schema'
import { scoreDay } from './day'

/**
 * The daily cap on perusal scores (#99): 15 distinct arrangements a day,
 * counted per email and per browser, whichever is reached first. A score
 * already opened today does not count again. The day is the America/New_York
 * calendar day.
 *
 * The cap is exact under concurrent requests: each decision holds a Postgres
 * advisory lock on the email and on the browser from before the count until
 * the view is committed, so two requests that share either one take turns. The
 * one gap: a view released because its PDF failed (`releaseScoreView`) also
 * uncounts a re-open of that score served in the same moment.
 * A database failure throws, and the caller must not serve the score.
 */

export const DAILY_SCORE_CAP = 15

/** Times the team's email about one person's refusal is tried in a day. */
const MAX_EMAIL_ATTEMPTS = 3

export type ScoreReader = { email: string; browserId: string }

export type CapDecision =
  /** `isNew`: this call recorded the view (false for a re-open, and always for a check). */
  | { allowed: true; isNew: boolean }
  /**
   * `emailAttempt`: which attempt at emailing the team the caller must now
   * make. 1 on this email's first refusal of the day; 2 or 3 after a failure
   * was recorded; otherwise null.
   */
  | { allowed: false; emailAttempt: number | null }

/** Decides whether `reader` may open the score now, and records the view if so. */
export const claimScoreView = (reader: ScoreReader, arrangementId: number, now: Date = new Date()): Promise<CapDecision> =>
  decide(reader, arrangementId, now, true)

/** The same decision without recording a view. A refusal still counts as hitting the cap. */
export const checkScoreView = (reader: ScoreReader, arrangementId: number, now: Date = new Date()): Promise<CapDecision> =>
  decide(reader, arrangementId, now, false)

function decide(reader: ScoreReader, arrangementId: number, now: Date, record: boolean): Promise<CapDecision> {
  const day = scoreDay(now)
  return db.transaction(async (tx): Promise<CapDecision> => {
    // Always email then browser, so two requests cannot deadlock.
    for (const key of [`score-email:${reader.email}`, `score-browser:${reader.browserId}`]) {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`)
    }

    const today = await tx
      .select({ email: perusalScoreViews.email, browserId: perusalScoreViews.browserId, arrangementId: perusalScoreViews.arrangementId })
      .from(perusalScoreViews)
      .where(openedBy(reader, day))
    const hasRoom = (opened: Set<number>) => opened.has(arrangementId) || opened.size < DAILY_SCORE_CAP
    const byEmail = new Set(today.filter((view) => view.email === reader.email).map((view) => view.arrangementId))
    const byBrowser = new Set(today.filter((view) => view.browserId === reader.browserId).map((view) => view.arrangementId))

    if (!hasRoom(byEmail) || !hasRoom(byBrowser)) {
      const [hit] = await tx
        .insert(perusalScoreCapHits)
        .values({ day, email: reader.email })
        .onConflictDoUpdate({
          target: [perusalScoreCapHits.day, perusalScoreCapHits.email],
          set: { emailAttempts: sql`${perusalScoreCapHits.emailAttempts} + 1`, emailFailed: false },
          setWhere: and(perusalScoreCapHits.emailFailed, lt(perusalScoreCapHits.emailAttempts, MAX_EMAIL_ATTEMPTS)),
        })
        .returning({ attempt: perusalScoreCapHits.emailAttempts })
      return { allowed: false, emailAttempt: hit?.attempt ?? null }
    }
    if (!record) return { allowed: true, isNew: false }

    const added = await tx
      .insert(perusalScoreViews)
      .values({ day, email: reader.email, browserId: reader.browserId, arrangementId })
      .onConflictDoNothing()
      .returning({ day: perusalScoreViews.day })
    return { allowed: true, isNew: added.length > 0 }
  })
}

/** Takes back a view just claimed whose score could not be served. */
export async function releaseScoreView(reader: ScoreReader, arrangementId: number, now: Date = new Date()): Promise<void> {
  await db
    .delete(perusalScoreViews)
    .where(
      and(
        eq(perusalScoreViews.day, scoreDay(now)),
        eq(perusalScoreViews.email, reader.email),
        eq(perusalScoreViews.browserId, reader.browserId),
        eq(perusalScoreViews.arrangementId, arrangementId)
      )
    )
}

/** Notes that the email attempt just made failed, so a later refusal today may try again. */
export async function recordEmailFailure(email: string, now: Date): Promise<void> {
  await db
    .update(perusalScoreCapHits)
    .set({ emailFailed: true })
    .where(and(eq(perusalScoreCapHits.day, scoreDay(now)), eq(perusalScoreCapHits.email, email)))
}

export type OpenedScore = { title: string; showTitle: string | null }

/** What counted toward the cap on `now`'s day: opened with this email or in this browser. Oldest first. */
export const scoresOpenedOn = (reader: ScoreReader, now: Date): Promise<OpenedScore[]> => listOpened(openedBy(reader, scoreDay(now)))

/** Every score ever opened with this email. Oldest first. */
export const scoresOpened = (email: string): Promise<OpenedScore[]> => listOpened(eq(perusalScoreViews.email, email))

const openedBy = (reader: ScoreReader, day: string): SQL | undefined =>
  and(
    eq(perusalScoreViews.day, day),
    or(eq(perusalScoreViews.email, reader.email), eq(perusalScoreViews.browserId, reader.browserId))
  )

async function listOpened(where: SQL | undefined): Promise<OpenedScore[]> {
  const rows = await db
    .select({ id: arrangements.id, title: arrangements.title, showTitle: shows.title })
    .from(perusalScoreViews)
    .innerJoin(arrangements, eq(arrangements.id, perusalScoreViews.arrangementId))
    .leftJoin(showArrangements, eq(showArrangements.arrangementId, arrangements.id))
    .leftJoin(shows, eq(shows.id, showArrangements.showId))
    .where(where)
    .orderBy(asc(perusalScoreViews.createdAt), asc(shows.id))
  // One line per part: it can have been opened on several days, and be on several shows.
  const byPart = new Map<number, OpenedScore>()
  for (const { id, ...score } of rows) if (!byPart.has(id)) byPart.set(id, score)
  return [...byPart.values()]
}
