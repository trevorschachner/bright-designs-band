import { clock, gradeLabel } from '@/lib/display'
import {
  BAND_SECTIONS,
  BAND_SECTION_LABELS,
  BUILD_SERVICE_LABELS,
  CHANGE_LABELS,
  LINE_STATUS_LABELS,
  REQUEST_STATUS_LABELS,
  type BandSize,
  type BuildService,
  type ChangeRequest,
  type LineStatus,
  type NewCustomBrief,
  type RequestStatus,
} from '@/lib/validation/show-requests'

/**
 * A stored build in words: one place that turns a request's fields into the
 * lines the team email, the Attio note, the admin page and its "Copy summary"
 * button all show. Pure and client-safe.
 */

/** "Winds 60 · Battery 12 · Color guard 16 (88 total)"; null when no count was given. */
export function bandSizeLabel(bandSize: BandSize | null | undefined): string | null {
  if (!bandSize) return null
  const parts = BAND_SECTIONS.flatMap((section) => {
    const n = bandSize[section]
    return n === null || n === undefined ? [] : [{ label: BAND_SECTION_LABELS[section], n }]
  })
  if (parts.length === 0) return null
  const total = parts.reduce((sum, part) => sum + part.n, 0)
  const list = parts.map((part) => `${part.label} ${part.n}`).join(' · ')
  return parts.length > 1 ? `${list} (${total} total)` : list
}

export const serviceLabels = (services: readonly string[]): string[] =>
  services.map((service) => BUILD_SERVICE_LABELS[service as BuildService]?.label ?? service)

export const changeLabel = (change: ChangeRequest): string => CHANGE_LABELS[change.kind]?.label ?? change.kind

export type DescribableLine = {
  kind: 'arrangement' | 'new_custom'
  title: string
  showTitle: string | null
  durationSeconds: number | null
  scene: string | null
  changes: ChangeRequest[]
  brief: NewCustomBrief | null
}

export type DescribedLine = {
  kind: 'arrangement' | 'new_custom'
  title: string
  /** The show a part comes from, or who a new custom piece is by. */
  detail: string | null
  role: string | null
  length: string | null
  link: string | null
  notes: string | null
  changes: { label: string; note: string }[]
}

export function describeLine(line: DescribableLine): DescribedLine {
  const custom = line.kind === 'new_custom'
  return {
    kind: line.kind,
    title: line.title,
    detail: custom ? line.brief?.artist || null : line.showTitle ? `from ${line.showTitle}` : null,
    role: line.scene,
    length: line.durationSeconds && line.durationSeconds > 0 ? clock(line.durationSeconds) : null,
    link: custom ? line.brief?.link || null : null,
    notes: custom ? line.brief?.notes || null : null,
    changes: line.changes.map((change) => ({ label: changeLabel(change), note: change.note })),
  }
}

export type SummarisableRequest = {
  status: RequestStatus
  directorName: string
  directorEmail: string
  directorRole: string | null
  school: string | null
  season: string | null
  bandSize: BandSize | null
  level: string | null
  services: string[]
  targetRuntime: string | null
  deadline: string | null
  notes: string | null
  lines: (DescribableLine & { lineStatus: LineStatus; clientNote: string | null })[]
}

/** The request as plain text, for pasting into an email or a proposal ("Copy summary"). */
export function requestSummary(request: SummarisableRequest): string {
  const head = [request.school, request.season ? `${request.season} season` : null].filter(Boolean).join(', ')
  const who = [request.directorName, request.directorRole].filter(Boolean).join(', ')
  const movements = request.lines.flatMap((line, index) => {
    const d = describeLine(line)
    const facts = [d.detail, d.role, d.length].filter(Boolean).join(' · ')
    return [
      `${index + 1}. ${d.kind === 'new_custom' ? 'New custom: ' : ''}${d.title}${facts ? ` (${facts})` : ''}` +
        (line.lineStatus !== 'pending' ? ` [${LINE_STATUS_LABELS[line.lineStatus]}]` : ''),
      ...(d.link ? [`   Link: ${d.link}`] : []),
      ...(d.notes ? [`   Notes: ${d.notes}`] : []),
      ...d.changes.map((change) => `   Change: ${change.label}${change.note ? `: ${change.note}` : ''}`),
      ...(line.clientNote ? [`   Our note: ${line.clientNote}`] : []),
    ]
  })
  const fields: [string, string | null][] = [
    ['Band', bandSizeLabel(request.bandSize)],
    ['Level', gradeLabel(request.level)],
    ['Services', serviceLabels(request.services).join(', ') || null],
    ['Target runtime', request.targetRuntime],
    ['Needs it by', request.deadline],
    ['Notes', request.notes],
  ]
  return [
    `Show build${head ? `: ${head}` : ''}`,
    `${who || 'Unknown'} <${request.directorEmail}>`,
    `Status: ${REQUEST_STATUS_LABELS[request.status].label}`,
    '',
    'Movements',
    ...movements,
    '',
    ...fields.flatMap(([label, value]) => (value ? [`${label}: ${value}`] : [])),
  ]
    .join('\n')
    .trim()
}
