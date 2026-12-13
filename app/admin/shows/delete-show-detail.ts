import type { DeleteShowPreview } from '@/lib/actions/shows'
import type { ActionResult } from '@/lib/actions/result'

const parts = (n: number) => `${n} part${n === 1 ? '' : 's'}`

/**
 * The extra line in the show delete dialog: how many parts go with the show
 * (those on this show only) and how many stay (also on another show). See
 * `deleteShow` in lib/actions/shows.ts.
 */
export function deleteShowDetail(preview: ActionResult<DeleteShowPreview>): string | null {
  if (!preview.ok) {
    return "Couldn't count this show's parts. Parts that are only on this show will be deleted with it."
  }
  const { partsDeleted, partsKept } = preview.data
  if (partsDeleted === 0 && partsKept === 0) return null
  if (partsDeleted === 0) {
    return `No parts will be deleted: its ${parts(partsKept)} ${partsKept === 1 ? 'is' : 'are'} also on another show and will stay.`
  }
  const deleted = `This also deletes its ${parts(partsDeleted)}, with ${partsDeleted === 1 ? 'its' : 'their'} audio, scores and other files.`
  if (partsKept === 0) return deleted
  return `${deleted} ${parts(partsKept)} ${partsKept === 1 ? 'is' : 'are'} also on another show and will stay.`
}
