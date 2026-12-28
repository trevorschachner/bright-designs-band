import Link from 'next/link';
import { requireAdminPage } from '@/lib/auth/page-guard';
import { getRequestsPage, isRequestStatus, type RequestListRow } from '@/lib/services/show-requests';
import { REQUEST_STATUSES, REQUEST_STATUS_LABELS, type RequestStatus } from '@/lib/validation/show-requests';
import { PageLinks, parsePage } from '@/components/features/admin/PageLinks';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 25;

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/New_York' });

function formatDate(iso: string | null): string {
  const time = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(time) ? '' : dateFormat.format(time);
}

/** Only Attio's own record links are rendered as links. */
const attioHref = (url: string | null) => (url?.startsWith('https://app.attio.com/') ? url : null);

function AttioCell({ row }: { row: RequestListRow }) {
  const href = attioHref(row.attioRecordUrl);
  if (row.attioSyncError) {
    return <span className="text-xs text-destructive" title={row.attioSyncError}>Sync failed</span>;
  }
  if (href) {
    return <a href={href} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">Open in Attio</a>;
  }
  return <span className="text-xs text-muted-foreground">{row.status === 'draft' ? 'Not sent yet' : 'Not synced'}</span>;
}

/**
 * Builds directors have sent from /build, newest first. The default view is
 * the working list (sent, not archived); the filter shows one status,
 * including drafts a director saved but has not sent. The layout requires
 * admin access; the explicit guard keeps this page safe if it ever moves.
 */
export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[]; status?: string | string[] }>;
}) {
  await requireAdminPage('canManageRequests');

  const params = await searchParams;
  const page = parsePage(params.page);
  const rawStatus = Array.isArray(params.status) ? params.status[0] : params.status;
  const status: RequestStatus | undefined = isRequestStatus(rawStatus) ? rawStatus : undefined;

  let result: Awaited<ReturnType<typeof getRequestsPage>> | null = null;
  try {
    result = await getRequestsPage({ page, limit: PAGE_SIZE, status });
  } catch (error) {
    console.error('Error fetching show requests:', error);
  }
  const totalPages = result ? Math.ceil(result.total / PAGE_SIZE) : 1;
  const counts = result?.counts ?? {};
  const open = REQUEST_STATUSES.filter((s) => s !== 'draft' && s !== 'archived').reduce((sum, s) => sum + (counts[s] ?? 0), 0);

  const filterClass = (active: boolean) =>
    cn(
      'rounded-full border px-3 py-1 text-sm',
      active ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-muted'
    );

  return (
    <div className="container mx-auto py-8 px-4">
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink href="/admin">Admin</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>Show requests</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <h1 className="text-4xl font-bold mb-2">Show requests</h1>
      <p className="text-muted-foreground mb-6 max-w-2xl">
        Builds directors put together on the site, newest first. Each one also goes to Attio as a deal when it is sent. Open a request to answer each movement; what you write in the note for the director shows on their private page.
      </p>

      <nav aria-label="Filter by status" className="mb-6 flex flex-wrap gap-2">
        <Link href="/admin/requests" className={filterClass(!status)} aria-current={!status ? 'page' : undefined}>
          Open ({open})
        </Link>
        {REQUEST_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/requests?status=${s}`}
            className={filterClass(status === s)}
            aria-current={status === s ? 'page' : undefined}
          >
            {REQUEST_STATUS_LABELS[s].label} ({counts[s] ?? 0})
          </Link>
        ))}
      </nav>

      {result === null ? (
        <p className="text-destructive">Could not load the requests. Reload to try again.</p>
      ) : result.data.length === 0 ? (
        <p>No requests {page > 1 ? 'on this page' : status ? 'with this status' : 'yet'}.</p>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sent</TableHead>
                <TableHead>School</TableHead>
                <TableHead>Director</TableHead>
                <TableHead>Season</TableHead>
                <TableHead>Movements</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Attio</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.data.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="whitespace-nowrap align-top">
                    <time dateTime={row.submittedAt ?? row.createdAt}>{formatDate(row.submittedAt ?? row.createdAt)}</time>
                  </TableCell>
                  <TableCell className="align-top">
                    <Link href={`/admin/requests/${row.id}`} className="font-medium hover:underline">
                      {row.school || 'No school given'}
                    </Link>
                  </TableCell>
                  <TableCell className="align-top">
                    {row.directorName || '—'}
                    <div className="text-xs text-muted-foreground break-all">{row.directorEmail}</div>
                  </TableCell>
                  <TableCell className="align-top">{row.season || '—'}</TableCell>
                  <TableCell className="align-top">
                    {row.lineCount}
                    <div className="flex flex-wrap gap-1 mt-1">
                      {row.newCustomCount > 0 && <Badge variant="secondary">{row.newCustomCount} new custom</Badge>}
                      {row.changeCount > 0 && (
                        <Badge variant="outline">{row.changeCount} {row.changeCount === 1 ? 'change' : 'changes'}</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="align-top">
                    <Badge variant={row.status === 'submitted' ? 'default' : 'outline'}>{REQUEST_STATUS_LABELS[row.status].label}</Badge>
                  </TableCell>
                  <TableCell className="align-top"><AttioCell row={row} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <PageLinks basePath="/admin/requests" page={page} totalPages={totalPages} total={result.total} extra={{ status }} />
        </div>
      )}
    </div>
  );
}
