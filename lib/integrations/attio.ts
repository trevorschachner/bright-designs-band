/**
 * Puts a contact-form submission into Attio, the team's CRM, the moment it
 * arrives. One call, `syncSubmissionToAttio`, does all of it:
 *
 * - **Person:** found by email, or created with the submitted name. An
 *   existing person's details are never edited (Attio may know them better than
 *   the form); only `syncPerusalScoresToAttio` adds its own two fields.
 * - **Company:** linked when exactly one Attio company has the school's name.
 *   Never created: schools are curated by hand, and a typo would make a
 *   duplicate. The note says when no single match was found.
 * - **Deal (inquiries only):** a person with an open deal (any stage but
 *   Signed or Lost) gets the note on that deal instead of a second one.
 *   Otherwise a new deal "<School>: <Season>" at stage Lead, source
 *   "Website form", owned by `ownerEmail`. Guide downloads get no deal.
 * - **Web attribution (new deals only):** where the visitor originally came
 *   from (lib/attribution.ts): Web channel, Web referrer, Web campaign,
 *   Landing page and a PostHog visitor link. An existing deal keeps its own.
 * - **Note:** every field of the submission, including the page it was sent
 *   from, on the deal (or on the person when there is no deal).
 *
 * A perusal score request (#102) is treated like an inquiry, with source
 * "Score request". What the person then opens goes through
 * `syncPerusalScoresToAttio` (at the end of this file), onto the person.
 *
 * A show build sent from /build goes through `syncShowRequestToAttio` (below)
 * under the same rules, with a deal typed Build-your-own or
 * Partial custom and a note listing every movement.
 *
 * Never throws: the result says what happened, so the route can store it and
 * the form never fails because Attio did. Attribute and option names match the
 * workspace set up on 2026-10-04 (_context/topics/sales-and-crm.md).
 */

import { INQUIRY_SERVICES } from '@/lib/content/contact';
import { campaignLabel, posthogPersonUrl, referrerDomain, webChannel, type FirstTouch } from '@/lib/attribution';

const API = 'https://api.attio.com/v2';
const REQUEST_TIMEOUT_MS = 8000;

/** Deal stages that end a deal; anything else counts as open. */
const CLOSED_STAGES = new Set(['Signed', 'Lost']);

/** Form service ids → Attio deal "Services" options (one or several). Unlisted ids go in the note only. */
const SERVICE_OPTIONS: Record<string, string | string[]> = {
  // The inquiry form's current ids (lib/content/contact.ts). The five options
  // named after a service were added to the workspace on 2026-12-12.
  // Custom music also ticks the three books, so deals can still be filtered by caption.
  'custom-music': ['Custom music', 'Winds', 'Percussion', 'Sound design'],
  'build-your-own': 'Build your own show',
  resale: 'Full show resale',
  aesthetic: 'Aesthetic design',
  coordination: 'Coordination',
  judging: 'Judging',
  // 'drill' and 'choreography' are unchanged; the rest are ids from earlier versions of the form.
  'wind-arranging': 'Winds',
  'music-arranging': 'Winds',
  percussion: 'Percussion',
  drill: 'Drill',
  'drill-design': 'Drill',
  choreography: 'Choreography',
  'program-coordination': 'Coordination',
  copyright: 'Copyright / licensing',
  'music-licensing': 'Copyright / licensing',
};

/** Names for the note, so it reads "Custom music" and not "custom-music". Older ids are shown as sent. */
const SERVICE_NAMES: Record<string, string> = Object.fromEntries(INQUIRY_SERVICES.map((s) => [s.id, s.label]));

export type AttioSubmission = {
  kind: 'inquiry' | 'resource_download' | 'score_request';
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  school?: string;
  role?: string;
  showInterest?: string;
  bandSize?: string;
  abilityLevel?: string;
  instrumentation?: string;
  services?: string[];
  message?: string;
  referralSource?: string;
  referralBandDirector?: string;
  /** Path the form was sent from, e.g. `/shows/hive-mind`. */
  pageUrl?: string;
  /** The page before that: an in-site path or an external URL. */
  referrerUrl?: string;
  /** The visitor's first visit to the site (lib/page-trail.ts). */
  firstTouch?: FirstTouch & { landingUrl?: string };
  /** PostHog distinct id, for the PostHog visitor link. */
  posthogId?: string;
  submissionId?: number;
  /** Absolute site URL, for the admin link in the note. */
  siteUrl?: string;
};

export type AttioSyncResult =
  | { status: 'synced'; recordUrl: string | null }
  | { status: 'skipped'; reason: string }
  | { status: 'failed'; error: string };

export type AttioDeps = {
  apiKey: string | undefined;
  /** Workspace member who owns new deals (Attio requires an owner). */
  ownerEmail: string;
  fetch?: typeof fetch;
  now?: Date;
};

type AttioRecord = {
  id: { record_id: string };
  web_url?: string;
  values: Record<string, Array<Record<string, unknown>>>;
};

class AttioError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

/**
 * The marching season an inquiry is most likely for. Shows are written over
 * the winter and spring for the fall, so from September on people are asking
 * about next year.
 */
export function seasonFor(date: Date): string {
  const year = date.getFullYear();
  return String(date.getMonth() >= 8 ? year + 1 : year);
}

export function attioServices(services: string[] | undefined): string[] {
  return [...new Set((services ?? []).flatMap((s) => SERVICE_OPTIONS[s] ?? []))];
}

export async function syncSubmissionToAttio(
  submission: AttioSubmission,
  deps: AttioDeps
): Promise<AttioSyncResult> {
  if (!deps.apiKey) return { status: 'skipped', reason: 'ATTIO_API_KEY is not set' };
  const call = client(deps.apiKey, deps.fetch ?? fetch);
  try {
    const now = deps.now ?? new Date();
    const company = submission.school ? await findCompany(call, submission.school) : { id: null, matches: 0 };
    const person = await findOrCreatePerson(call, submission, company.id);

    let parent: { object: 'deals' | 'people'; record: AttioRecord } = { object: 'people', record: person };
    let dealNote = '';
    if (submission.kind !== 'resource_download') {
      const open = await findOpenDeal(call, person.id.record_id);
      if (open) {
        parent = { object: 'deals', record: open };
        dealNote = 'Added to the open deal this person already had.';
      } else {
        parent = { object: 'deals', record: await createDeal(call, submission, person, company.id, deps.ownerEmail, now) };
      }
    }

    await call('POST', '/notes', {
      data: {
        parent_object: parent.object,
        parent_record_id: parent.record.id.record_id,
        title: noteTitle(submission),
        format: 'plaintext',
        content: noteBody(submission, company.matches, dealNote),
      },
    });
    return { status: 'synced', recordUrl: parent.record.web_url ?? person.web_url ?? null };
  } catch (error) {
    return { status: 'failed', error: error instanceof Error ? error.message : String(error) };
  }
}

type Call = (method: 'GET' | 'POST' | 'PATCH', path: string, body?: unknown) => Promise<{ data: unknown }>;

function client(apiKey: string, fetchImpl: typeof fetch): Call {
  return async (method, path, body) => {
    const response = await fetchImpl(`${API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      // Attio's error body names the attribute or option it rejected.
      const detail = await response.text().catch(() => '');
      throw new AttioError(`Attio ${method} ${path.split('?')[0]} → ${response.status}: ${detail.slice(0, 300)}`, response.status);
    }
    return (await response.json()) as { data: unknown };
  };
}

async function findCompany(call: Call, school: string): Promise<{ id: string | null; matches: number }> {
  const { data } = await call('POST', '/objects/companies/records/query', {
    filter: { name: { $eq: school } },
    limit: 2,
  });
  const rows = data as AttioRecord[];
  return { id: rows.length === 1 ? rows[0].id.record_id : null, matches: rows.length };
}

async function findOrCreatePerson(
  call: Call,
  s: Pick<AttioSubmission, 'email' | 'firstName' | 'lastName'>,
  companyId: string | null
): Promise<AttioRecord> {
  const existing = await findPerson(call, s.email);
  if (existing) return existing;

  const fullName = [s.firstName, s.lastName].filter(Boolean).join(' ');
  const values: Record<string, unknown> = {
    email_addresses: [s.email],
    name: [{ first_name: s.firstName, last_name: s.lastName, full_name: fullName || s.email }],
  };
  if (companyId) values.company = [{ target_object: 'companies', target_record_id: companyId }];
  try {
    const created = await call('POST', '/objects/people/records', { data: { values } });
    return created.data as AttioRecord;
  } catch (error) {
    // Attio allows one person per email. A score request and the first score
    // it opens sync at the same moment, so the other may have just made them.
    const raced = await findPerson(call, s.email);
    if (raced) return raced;
    throw error;
  }
}

async function findPerson(call: Call, email: string): Promise<AttioRecord | undefined> {
  const { data } = await call('POST', '/objects/people/records/query', {
    filter: { email_addresses: email },
    limit: 1,
  });
  return (data as AttioRecord[])[0];
}

async function findOpenDeal(call: Call, personId: string): Promise<AttioRecord | null> {
  const { data } = await call('POST', '/objects/deals/records/query', {
    filter: { associated_people: { target_object: 'people', target_record_id: personId } },
    sorts: [{ attribute: 'created_at', direction: 'desc' }],
    limit: 25,
  });
  const deals = data as AttioRecord[];
  return deals.find((deal) => !CLOSED_STAGES.has(stageTitle(deal))) ?? null;
}

function stageTitle(deal: AttioRecord): string {
  const status = deal.values.stage?.[0]?.status as { title?: string } | undefined;
  return status?.title ?? '';
}

async function createDeal(
  call: Call,
  s: AttioSubmission,
  person: AttioRecord,
  companyId: string | null,
  ownerEmail: string,
  now: Date
): Promise<AttioRecord> {
  const season = seasonFor(now);
  const who = s.school || [s.firstName, s.lastName].filter(Boolean).join(' ') || s.email;
  const values: Record<string, unknown> = {
    name: `${who}: ${season}`,
    stage: 'Lead',
    owner: ownerEmail,
    source: await dealSource(call, s.kind),
    associated_people: [{ target_object: 'people', target_record_id: person.id.record_id }],
  };
  // A season with no option yet (2028 before someone adds it) would reject
  // the whole deal; leave it off and let the name carry it.
  if (await hasOption(call, 'season', season)) values.season = season;
  const services = attioServices(s.services);
  if (services.length) values.services = services;
  if (s.showInterest?.startsWith('Show:')) values.deal_type = 'Resale';
  if (companyId) values.associated_company = [{ target_object: 'companies', target_record_id: companyId }];
  Object.assign(values, webAttribution(s));
  const created = await call('POST', '/objects/deals/records', { data: { values } });
  return created.data as AttioRecord;
}

/**
 * The deal's web-attribution fields. Web channel is always set for a website
 * deal ("Direct" when nothing is known); the rest only when there is a value.
 */
export function webAttribution(s: Pick<AttioSubmission, 'firstTouch' | 'posthogId'>): Record<string, string> {
  const touch = s.firstTouch ?? {};
  const values: Record<string, string> = { web_channel: webChannel(touch) };
  const domain = referrerDomain(touch.referrer);
  const campaign = campaignLabel(touch);
  const visitor = posthogPersonUrl(s.posthogId);
  if (domain) values.web_referrer = domain;
  if (campaign) values.web_campaign = campaign;
  if (touch.landingUrl) values.web_landing_page = touch.landingUrl;
  if (visitor) values.posthog_visitor = visitor;
  return values;
}

async function hasOption(call: Call, attribute: string, title: string): Promise<boolean> {
  const { data } = await call('GET', `/objects/deals/attributes/${attribute}/options`);
  return (data as Array<{ title: string; is_archived: boolean }>).some((o) => o.title === title && !o.is_archived);
}

/** "Score request" once Attio has that option; until then it would reject the whole deal. */
async function dealSource(call: Call, kind: AttioSubmission['kind']): Promise<string> {
  const source = 'Score request';
  return kind === 'score_request' && (await hasOption(call, 'source', source)) ? source : 'Website form';
}

function noteTitle(s: AttioSubmission): string {
  if (s.kind === 'score_request') return 'Website: perusal score request';
  return s.kind === 'resource_download' ? 'Website: guide download' : 'Website inquiry';
}

function noteBody(s: AttioSubmission, companyMatches: number, dealNote: string): string {
  const lines: Array<[string, string | undefined]> = [
    ['Message', s.message],
    ['Interested in', s.showInterest],
    ['School', s.school],
    ['Role', s.role],
    ['Band size', s.bandSize],
    ['Ability level', s.abilityLevel],
    ['Instrumentation / notes', s.instrumentation],
    ['Services', s.services?.map((id) => SERVICE_NAMES[id] ?? id).join(', ')],
    ['Phone', s.phone],
    ['Heard about us', s.referralSource],
    ['Referred by', s.referralBandDirector],
    ['Sent from page', s.pageUrl],
    ['Came from', s.referrerUrl],
    ['First visit from', s.firstTouch ? `${webChannel(s.firstTouch)}${referrerDomain(s.firstTouch.referrer) ? ` (${referrerDomain(s.firstTouch.referrer)})` : ''}` : undefined],
    ['First landing page', s.firstTouch?.landingUrl],
    ['Campaign', s.firstTouch ? campaignLabel(s.firstTouch) : undefined],
    ['PostHog visitor', posthogPersonUrl(s.posthogId)],
  ];
  const body = lines.filter(([, v]) => v && v.trim()).map(([k, v]) => `${k}: ${v!.trim()}`);
  if (s.school && companyMatches !== 1) {
    body.push(
      companyMatches === 0
        ? `No Attio company is named "${s.school}"; link one by hand.`
        : `Several Attio companies are named "${s.school}"; link the right one by hand.`
    );
  }
  if (dealNote) body.push(dealNote);
  if (s.siteUrl) body.push(`Admin: ${s.siteUrl}/admin/inquiries`);
  return body.join('\n');
}

// ---------------------------------------------------------------------------
// Show builds (#85)
// ---------------------------------------------------------------------------

/** Builder service ids (lib/validation/show-requests.ts) → Attio deal "Services" options. */
const BUILD_SERVICE_OPTIONS: Record<string, string> = {
  winds: 'Winds',
  percussion: 'Percussion',
  'sound-design': 'Sound design',
  drill: 'Drill',
  choreography: 'Choreography',
  coordination: 'Coordination',
};

export type AttioRequestLine = {
  kind: 'arrangement' | 'new_custom';
  title: string;
  /** The show the part comes from, or the artist of a new custom piece. */
  detail?: string | null;
  role?: string | null;
  /** `m:ss`, when known. */
  length?: string | null;
  link?: string | null;
  notes?: string | null;
  /** Change requests, already in words: "Cut it or extend it: about 1:30". */
  changes: string[];
};

export type AttioShowRequest = {
  requestId: string;
  email: string;
  firstName: string;
  lastName: string;
  school?: string | null;
  role?: string | null;
  /** The fall the show is for, as the director chose it. */
  season?: string | null;
  services: string[];
  lines: AttioRequestLine[];
  bandSize?: string | null;
  level?: string | null;
  targetRuntime?: string | null;
  deadline?: string | null;
  notes?: string | null;
  pageUrl?: string;
  referrerUrl?: string;
  firstTouch?: FirstTouch & { landingUrl?: string };
  posthogId?: string;
  siteUrl?: string;
};

/** What an earlier attempt already made, so a retry never makes it twice. */
export type AttioKnownRecords = { dealId?: string | null };

export type AttioRequestResult =
  | { status: 'synced'; personId: string; dealId: string; recordUrl: string | null }
  | { status: 'skipped'; reason: string }
  // The ids reached before the failure, so the next attempt continues from them.
  | { status: 'failed'; error: string; personId?: string; dealId?: string; recordUrl?: string | null };

export function buildDealType(lines: Pick<AttioRequestLine, 'kind'>[]): 'Partial custom' | 'Build-your-own' {
  return lines.some((line) => line.kind === 'new_custom') ? 'Partial custom' : 'Build-your-own';
}

/**
 * Puts a show build into Attio under the contact form's rules: one person
 * per email (never edited), the school linked only on an exact single match,
 * and one open deal per person.
 *
 * - A person with an open deal gets the build note on that deal, and the
 *   deal's type set to Build-your-own / Partial custom.
 * - Otherwise a new deal "<School>: <Season> build": stage Lead, source
 *   "Website form", owned by `ownerEmail`, with season, services and the web
 *   attribution.
 * - **Idempotent:** pass the `dealId` stored from an earlier attempt and no
 *   deal is looked up or created; only the note is posted again.
 *
 * Status changes in admin are never written here: Attio stays the sales record.
 */
export async function syncShowRequestToAttio(
  request: AttioShowRequest,
  deps: AttioDeps,
  known: AttioKnownRecords = {}
): Promise<AttioRequestResult> {
  if (!deps.apiKey) return { status: 'skipped', reason: 'ATTIO_API_KEY is not set' };
  const call = client(deps.apiKey, deps.fetch ?? fetch);
  const reached: { personId?: string; dealId?: string; recordUrl?: string | null } = {};
  if (known.dealId) reached.dealId = known.dealId;
  try {
    const company = request.school ? await findCompany(call, request.school) : { id: null, matches: 0 };
    const person = await findOrCreatePerson(
      call,
      { email: request.email, firstName: request.firstName, lastName: request.lastName },
      company.id
    );
    reached.personId = person.id.record_id;
    const dealType = buildDealType(request.lines);

    let dealNote = '';
    if (!reached.dealId) {
      const open = await findOpenDeal(call, person.id.record_id);
      if (open) {
        reached.dealId = open.id.record_id;
        reached.recordUrl = open.web_url ?? null;
        dealNote = 'Added to the open deal this person already had.';
        if (await hasOption(call, 'deal_type', dealType)) {
          await call('PATCH', `/objects/deals/records/${open.id.record_id}`, { data: { values: { deal_type: dealType } } });
        }
      } else {
        const created = await createBuildDeal(call, request, person, company.id, deps.ownerEmail, dealType);
        reached.dealId = created.id.record_id;
        reached.recordUrl = created.web_url ?? null;
      }
    }

    await call('POST', '/notes', {
      data: {
        parent_object: 'deals',
        parent_record_id: reached.dealId,
        title: `Website: show build (${dealType})`,
        format: 'plaintext',
        content: buildNoteBody(request, company.matches, dealNote, dealType),
      },
    });
    return { status: 'synced', personId: reached.personId, dealId: reached.dealId, recordUrl: reached.recordUrl ?? null };
  } catch (error) {
    return { status: 'failed', error: error instanceof Error ? error.message : String(error), ...reached };
  }
}

async function createBuildDeal(
  call: Call,
  r: AttioShowRequest,
  person: AttioRecord,
  companyId: string | null,
  ownerEmail: string,
  dealType: string
): Promise<AttioRecord> {
  const who = r.school || [r.firstName, r.lastName].filter(Boolean).join(' ') || r.email;
  const values: Record<string, unknown> = {
    name: `${who}: ${r.season ? `${r.season} ` : ''}build`,
    stage: 'Lead',
    owner: ownerEmail,
    source: 'Website form',
    associated_people: [{ target_object: 'people', target_record_id: person.id.record_id }],
  };
  // An option Attio does not have would reject the whole deal; the name and
  // the note still carry the value.
  if (r.season && (await hasOption(call, 'season', r.season))) values.season = r.season;
  if (await hasOption(call, 'deal_type', dealType)) values.deal_type = dealType;
  const services = [...new Set(r.services.map((s) => BUILD_SERVICE_OPTIONS[s]).filter((s): s is string => Boolean(s)))];
  if (services.length) values.services = services;
  if (companyId) values.associated_company = [{ target_object: 'companies', target_record_id: companyId }];
  Object.assign(values, webAttribution(r));
  const created = await call('POST', '/objects/deals/records', { data: { values } });
  return created.data as AttioRecord;
}

function buildNoteBody(r: AttioShowRequest, companyMatches: number, dealNote: string, dealType: string): string {
  const movements = r.lines.flatMap((line, index) => {
    const facts = [line.detail, line.role, line.length].filter((v) => v && v.trim()).join(' · ');
    const head = `${index + 1}. ${line.kind === 'new_custom' ? 'NEW: ' : ''}${line.title}${facts ? ` (${facts})` : ''}`;
    return [
      head,
      ...(line.link ? [`   Link: ${line.link}`] : []),
      ...(line.notes?.trim() ? [`   Notes: ${line.notes.trim()}`] : []),
      ...line.changes.map((change) => `   Change: ${change}`),
    ];
  });
  const fields: Array<[string, string | null | undefined]> = [
    ['School', r.school],
    ['Role', r.role],
    ['Season', r.season],
    ['Band', r.bandSize],
    ['Level', r.level],
    ['Services', r.services.map((s) => BUILD_SERVICE_OPTIONS[s] ?? s).join(', ')],
    ['Target runtime', r.targetRuntime],
    ['Deadline', r.deadline],
    ['Notes', r.notes],
    ['Sent from page', r.pageUrl],
    ['Came from', r.referrerUrl],
    ['First visit from', r.firstTouch ? `${webChannel(r.firstTouch)}${referrerDomain(r.firstTouch.referrer) ? ` (${referrerDomain(r.firstTouch.referrer)})` : ''}` : undefined],
    ['First landing page', r.firstTouch?.landingUrl],
    ['Campaign', r.firstTouch ? campaignLabel(r.firstTouch) : undefined],
    ['PostHog visitor', posthogPersonUrl(r.posthogId)],
  ];
  const body = [
    `Show build from the website: ${dealType}.`,
    '',
    'Movements:',
    ...movements,
    '',
    ...fields.filter(([, v]) => v && v.trim()).map(([k, v]) => `${k}: ${v!.trim()}`),
  ];
  if (r.school && companyMatches !== 1) {
    body.push(
      companyMatches === 0
        ? `No Attio company is named "${r.school}"; link one by hand.`
        : `Several Attio companies are named "${r.school}"; link the right one by hand.`
    );
  }
  if (dealNote) body.push(dealNote);
  if (r.siteUrl) body.push(`Admin: ${r.siteUrl}/admin/requests/${r.requestId}`);
  return body.join('\n');
}

// ---------------------------------------------------------------------------
// Perusal scores opened (#102)
// ---------------------------------------------------------------------------

/** Person attributes set up by hand in Attio: a text field, and a multi-select with this option. */
const SCORES_OPENED_ATTRIBUTE = 'perusal_scores_opened';
const TAGS_ATTRIBUTE = 'tags';
const SCORE_LIMIT_TAG = 'hit score limit';

export type AttioScoreActivity = {
  /** Titles, already in words. `all` is every score this person ever opened. */
  opened?: { latest: string; all: string[] };
  /** They were refused at the daily cap. */
  hitLimit?: boolean;
};

/**
 * Records what a score requester did on their person record: the list of
 * scores they opened, and the "hit score limit" tag. Those two attributes are
 * ours, so this is the one place an existing person is written to; their name,
 * email and company are still never changed. Where an attribute (or the tag
 * option) is not set up in Attio, a note on the person says the same thing.
 *
 * Never throws.
 */
export async function syncPerusalScoresToAttio(
  lead: Pick<AttioSubmission, 'email' | 'firstName' | 'lastName' | 'school'>,
  activity: AttioScoreActivity,
  deps: Pick<AttioDeps, 'apiKey' | 'fetch'>
): Promise<AttioSyncResult> {
  if (!deps.apiKey) return { status: 'skipped', reason: 'ATTIO_API_KEY is not set' };
  const call = client(deps.apiKey, deps.fetch ?? fetch);
  try {
    const company = lead.school ? await findCompany(call, lead.school) : { id: null };
    const person = await findOrCreatePerson(call, lead, company.id);
    const { opened, hitLimit } = activity;
    if (opened) {
      const note = { title: 'Perusal score opened', content: opened.latest };
      await setOrNote(call, person, { [SCORES_OPENED_ATTRIBUTE]: opened.all.join('\n') }, note);
    }
    if (hitLimit) {
      const note = { title: SCORE_LIMIT_TAG, content: 'Reached the daily perusal score limit.' };
      // PATCH adds to a multi-select; it does not replace the tags already there.
      await setOrNote(call, person, { [TAGS_ATTRIBUTE]: [SCORE_LIMIT_TAG] }, note);
    }
    return { status: 'synced', recordUrl: person.web_url ?? null };
  } catch (error) {
    return { status: 'failed', error: error instanceof Error ? error.message : String(error) };
  }
}

async function setOrNote(
  call: Call,
  person: AttioRecord,
  values: Record<string, unknown>,
  note: { title: string; content: string }
): Promise<void> {
  const id = person.id.record_id;
  try {
    await call('PATCH', `/objects/people/records/${id}`, { data: { values } });
  } catch (error) {
    // 400 and 404 are how Attio refuses an attribute or option it does not have.
    if (!(error instanceof AttioError) || ![400, 404].includes(error.status)) throw error;
    await call('POST', '/notes', { data: { parent_object: 'people', parent_record_id: id, format: 'plaintext', ...note } });
  }
}
