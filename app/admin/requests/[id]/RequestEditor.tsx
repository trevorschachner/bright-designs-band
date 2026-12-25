'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { retryAttioSync, updateRequestItem, updateRequestStatus } from '@/lib/actions/show-requests';
import { actionMessage } from '@/lib/actions/result';
import { bandSizeLabel, describeLine, requestSummary, serviceLabels } from '@/lib/build/describe';
import { gradeLabel } from '@/lib/display';
import type { AdminRequestDetail, AdminRequestLine } from '@/lib/services/show-requests';
import {
  LINE_STATUSES,
  LINE_STATUS_LABELS,
  REQUEST_STATUS_LABELS,
  STAFF_STATUSES,
  type LineStatus,
  type RequestStatus,
} from '@/lib/validation/show-requests';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const selectClass =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/New_York' });

function formatDate(iso: string | null): string {
  const time = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(time) ? '' : dateFormat.format(time);
}

/** Only Attio's own record links, and only http(s) links a director gave, are rendered as links. */
const attioHref = (url: string | null) => (url?.startsWith('https://app.attio.com/') ? url : null);
const webHref = (url: string | null) => (url && /^https?:\/\//.test(url) ? url : null);

const STALE = 'Someone else changed this request. Reload to see their changes, then save again.';

type Message = { tone: 'ok' | 'error'; text: string } | null;

function Note({ message }: { message: Message }) {
  if (!message) return null;
  return (
    <p role="status" className={message.tone === 'error' ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>
      {message.text}
    </p>
  );
}

function LineCard({
  requestId,
  line,
  index,
  stamp,
  onSaved,
}: {
  requestId: string;
  line: AdminRequestLine;
  index: number;
  stamp: string;
  onSaved: (line: AdminRequestLine, updatedAt: string) => void;
}) {
  const [lineStatus, setLineStatus] = useState<LineStatus>(line.lineStatus);
  const [clientNote, setClientNote] = useState(line.clientNote ?? '');
  const [internalNote, setInternalNote] = useState(line.internalNote ?? '');
  const [message, setMessage] = useState<Message>(null);
  const [pending, startTransition] = useTransition();

  const described = describeLine(line);
  const facts = [described.detail, described.role, described.length].filter(Boolean).join(' · ');
  const dirty =
    lineStatus !== line.lineStatus || clientNote.trim() !== (line.clientNote ?? '') || internalNote.trim() !== (line.internalNote ?? '');
  const link = webHref(described.link);

  const save = () =>
    startTransition(async () => {
      setMessage(null);
      const result = await updateRequestItem({ requestId, itemId: line.id, lineStatus, clientNote, internalNote, updatedAt: stamp });
      if (!result.ok) {
        setMessage({ tone: 'error', text: actionMessage(result, { stale: STALE }) });
        return;
      }
      onSaved(
        { ...line, lineStatus: result.data.lineStatus, clientNote: result.data.clientNote, internalNote: result.data.internalNote },
        result.data.updatedAt
      );
      setClientNote(result.data.clientNote ?? '');
      setInternalNote(result.data.internalNote ?? '');
      setMessage({ tone: 'ok', text: 'Saved.' });
    });

  return (
    <li className="rounded-md border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold">
            <span className="text-muted-foreground">{index + 1}.</span> {described.title}
          </h3>
          {facts && <p className="text-sm text-muted-foreground">{facts}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {line.kind === 'new_custom' && <Badge variant="secondary">New custom</Badge>}
          {line.fromShowId !== null && <Badge variant="outline">Whole show</Badge>}
          {line.kind === 'arrangement' &&
            (line.arrangementId ? (
              <Link href={`/admin/arrangements/${line.arrangementId}`} className="text-sm text-primary hover:underline">
                Open arrangement
              </Link>
            ) : (
              <span className="text-sm text-destructive">No longer in the catalog</span>
            ))}
        </div>
      </div>

      {/* The site's player bar is not shown in admin, so each line has its own. */}
      {line.audioUrl && (
        <audio controls preload="none" src={line.audioUrl} className="mt-3 w-full max-w-md">
          <track kind="captions" />
        </audio>
      )}

      {(described.changes.length > 0 || described.notes || described.link) && (
        <div className="mt-3 rounded-md bg-muted p-3 text-sm">
          <p className="mb-1 font-medium">What the director asked for</p>
          {described.changes.length > 0 && (
            <ul className="list-disc pl-5">
              {described.changes.map((change, i) => (
                <li key={i}>
                  <span className="font-medium">{change.label}</span>
                  {change.note && <span className="whitespace-pre-wrap">: {change.note}</span>}
                </li>
              ))}
            </ul>
          )}
          {described.link && (
            <p className="break-all">
              Link:{' '}
              {link ? (
                <a href={link} target="_blank" rel="noreferrer nofollow" className="text-primary hover:underline">{described.link}</a>
              ) : (
                described.link
              )}
            </p>
          )}
          {described.notes && <p className="whitespace-pre-wrap">{described.notes}</p>}
        </div>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-[14rem_1fr_1fr]">
        <div>
          <Label htmlFor={`status-${line.id}`}>Our answer</Label>
          <select
            id={`status-${line.id}`}
            className={`${selectClass} mt-1`}
            value={lineStatus}
            onChange={(event) => setLineStatus(event.target.value as LineStatus)}
          >
            {LINE_STATUSES.map((status) => (
              <option key={status} value={status}>{LINE_STATUS_LABELS[status]}</option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor={`client-${line.id}`}>Note for the director</Label>
          <Textarea
            id={`client-${line.id}`}
            className="mt-1"
            rows={3}
            maxLength={2000}
            value={clientNote}
            onChange={(event) => setClientNote(event.target.value)}
            aria-describedby={`client-hint-${line.id}`}
          />
          <p id={`client-hint-${line.id}`} className="mt-1 text-xs text-muted-foreground">Shows on their private page.</p>
        </div>
        <div>
          <Label htmlFor={`internal-${line.id}`}>Internal note</Label>
          <Textarea
            id={`internal-${line.id}`}
            className="mt-1"
            rows={3}
            maxLength={2000}
            value={internalNote}
            onChange={(event) => setInternalNote(event.target.value)}
            aria-describedby={`internal-hint-${line.id}`}
          />
          <p id={`internal-hint-${line.id}`} className="mt-1 text-xs text-muted-foreground">Only the team sees this.</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Button type="button" size="sm" onClick={save} disabled={pending || !dirty}>
          {pending ? 'Saving…' : 'Save movement'}
        </Button>
        <Note message={message} />
      </div>
    </li>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  if (children === null || children === undefined || children === '') return null;
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-wrap break-words">{children}</dd>
    </div>
  );
}

export function RequestEditor({ request: initial }: { request: AdminRequestDetail }) {
  const [request, setRequest] = useState(initial);
  const [status, setStatus] = useState<RequestStatus>(initial.status);
  const [statusMessage, setStatusMessage] = useState<Message>(null);
  const [attioMessage, setAttioMessage] = useState<Message>(null);
  const [copied, setCopied] = useState<Message>(null);
  const [savingStatus, startStatus] = useTransition();
  const [syncing, startSync] = useTransition();

  const isDraft = request.status === 'draft';
  const attio = attioHref(request.attioRecordUrl);
  const attribution = request.attribution;

  const saveStatus = () =>
    startStatus(async () => {
      setStatusMessage(null);
      if (status === 'draft') return;
      const result = await updateRequestStatus({ id: request.id, status, updatedAt: request.updatedAt });
      if (!result.ok) {
        setStatusMessage({ tone: 'error', text: actionMessage(result, { stale: STALE }) });
        return;
      }
      setRequest((current) => ({ ...current, status: result.data.status, updatedAt: result.data.updatedAt }));
      setStatusMessage({
        tone: 'ok',
        text: result.data.status === 'archived' ? 'Archived. The director’s link no longer opens.' : 'Saved.',
      });
    });

  const retry = () =>
    startSync(async () => {
      setAttioMessage(null);
      const result = await retryAttioSync({ id: request.id });
      if (!result.ok) {
        setAttioMessage({ tone: 'error', text: actionMessage(result) });
        return;
      }
      setRequest((current) => ({
        ...current,
        attioRecordUrl: result.data.attioRecordUrl,
        attioSyncError: result.data.attioSyncError,
        attioSyncedAt: result.data.attioSyncedAt,
      }));
      setAttioMessage(
        result.data.synced
          ? { tone: 'ok', text: 'Synced.' }
          : result.data.attioSyncError
            ? { tone: 'error', text: 'Attio did not take it. The error is below.' }
            : { tone: 'error', text: 'Attio is not connected in this environment.' }
      );
    });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(requestSummary(request));
      setCopied({ tone: 'ok', text: 'Copied.' });
    } catch {
      setCopied({ tone: 'error', text: 'Could not copy. Select the text on the page instead.' });
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">{request.school || 'No school given'}</h1>
          <p className="mt-1 text-muted-foreground">
            {[request.season ? `${request.season} season` : null, isDraft ? 'saved' : 'sent', formatDate(request.submittedAt ?? request.createdAt)]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Note message={copied} />
          <Button type="button" variant="outline" onClick={copy}>Copy summary</Button>
        </div>
      </header>

      <section aria-labelledby="request-status" className="rounded-md border p-4">
        <h2 id="request-status" className="mb-3 text-lg font-semibold">Status</h2>
        {isDraft ? (
          <p className="text-sm text-muted-foreground">
            This is a draft the director saved and has not sent. It is theirs until they send it; nothing here can be changed yet.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-56">
                <Label htmlFor="request-status-select">Where this request stands</Label>
                <select
                  id="request-status-select"
                  className={`${selectClass} mt-1`}
                  value={status}
                  onChange={(event) => setStatus(event.target.value as RequestStatus)}
                >
                  {STAFF_STATUSES.map((s) => (
                    <option key={s} value={s}>{REQUEST_STATUS_LABELS[s].label}</option>
                  ))}
                </select>
              </div>
              <Button type="button" onClick={saveStatus} disabled={savingStatus || status === request.status}>
                {savingStatus ? 'Saving…' : 'Save status'}
              </Button>
              <Note message={statusMessage} />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {status === 'archived'
                ? 'Archiving turns the director’s private link off.'
                : `The director reads: “${REQUEST_STATUS_LABELS[status].director}”`}
            </p>
          </>
        )}
      </section>

      <section aria-labelledby="request-who" className="rounded-md border p-4">
        <h2 id="request-who" className="mb-3 text-lg font-semibold">Who and what band</h2>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Fact label="Director">{[request.directorName, request.directorRole].filter(Boolean).join(', ')}</Fact>
          <Fact label="Email">
            <a href={`mailto:${request.directorEmail}`} className="break-all text-primary hover:underline">{request.directorEmail}</a>
          </Fact>
          <Fact label="School">{request.school}</Fact>
          <Fact label="Season">{request.season}</Fact>
          <Fact label="Band">{bandSizeLabel(request.bandSize)}</Fact>
          <Fact label="Level">{gradeLabel(request.level)}</Fact>
          <Fact label="Services">{serviceLabels(request.services).join(', ')}</Fact>
          <Fact label="Target runtime">{request.targetRuntime}</Fact>
          <Fact label="Needs it by">{request.deadline}</Fact>
        </dl>
        {request.notes && (
          <dl className="mt-4"><Fact label="Their notes">{request.notes}</Fact></dl>
        )}
      </section>

      <section aria-labelledby="request-movements">
        <h2 id="request-movements" className="mb-3 text-lg font-semibold">Movements ({request.lines.length})</h2>
        {isDraft ? (
          <ol className="list-decimal space-y-1 pl-6">
            {request.lines.map((line) => {
              const d = describeLine(line);
              return <li key={line.id}>{d.title}{d.detail ? ` (${d.detail})` : ''}</li>;
            })}
          </ol>
        ) : (
          <ol className="space-y-4">
            {request.lines.map((line, index) => (
              <LineCard
                key={line.id}
                requestId={request.id}
                line={line}
                index={index}
                stamp={request.updatedAt}
                onSaved={(saved, updatedAt) =>
                  setRequest((current) => ({
                    ...current,
                    updatedAt,
                    lines: current.lines.map((l) => (l.id === saved.id ? saved : l)),
                  }))
                }
              />
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="request-attio" className="rounded-md border p-4">
        <h2 id="request-attio" className="mb-3 text-lg font-semibold">Attio</h2>
        {isDraft ? (
          <p className="text-sm text-muted-foreground">Drafts are not sent to Attio. It becomes a deal when the director sends it.</p>
        ) : (
          <div className="space-y-3 text-sm">
            {request.attioSyncError ? (
              <p className="text-destructive">Sync failed{request.attioSyncedAt ? ` ${formatDate(request.attioSyncedAt)}` : ''}: <span className="break-words">{request.attioSyncError}</span></p>
            ) : request.attioSyncedAt ? (
              <p>Synced {formatDate(request.attioSyncedAt)}.</p>
            ) : (
              <p className="text-muted-foreground">Not synced yet.</p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              {attio && (
                <Button asChild variant="outline" size="sm">
                  <a href={attio} target="_blank" rel="noreferrer">Open in Attio</a>
                </Button>
              )}
              <Button type="button" variant="outline" size="sm" onClick={retry} disabled={syncing}>
                {syncing ? 'Syncing…' : request.attioSyncedAt && !request.attioSyncError ? 'Sync again' : 'Retry Attio sync'}
              </Button>
              <Note message={attioMessage} />
            </div>
            <p className="text-muted-foreground">
              Syncing again updates the same deal and adds a fresh note; it does not make a second deal.
            </p>
          </div>
        )}
        {request.emailError && (
          <p className="mt-3 text-sm text-destructive">An email about this request did not send: <span className="break-words">{request.emailError}</span></p>
        )}
      </section>

      {attribution && (attribution.pageUrl || attribution.referrerUrl || attribution.firstTouch) && (
        <section aria-labelledby="request-source" className="rounded-md border p-4">
          <h2 id="request-source" className="mb-3 text-lg font-semibold">Where they came from</h2>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <Fact label="Sent from">{attribution.pageUrl}</Fact>
            <Fact label="Page before">{attribution.referrerUrl}</Fact>
            <Fact label="First landed on">{attribution.firstTouch?.landingUrl}</Fact>
            <Fact label="First referrer">{attribution.firstTouch?.referrer}</Fact>
            <Fact label="Campaign">
              {[attribution.firstTouch?.utmSource, attribution.firstTouch?.utmMedium, attribution.firstTouch?.utmCampaign].filter(Boolean).join(' / ')}
            </Fact>
          </dl>
        </section>
      )}
    </div>
  );
}
