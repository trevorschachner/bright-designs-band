import { notFound } from 'next/navigation';
import { requireAdminPage } from '@/lib/auth/page-guard';
import { getRequestForAdmin } from '@/lib/services/show-requests';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { RequestEditor } from './RequestEditor';

export const dynamic = 'force-dynamic';

/**
 * One show request: who sent it, each movement with its changes, and the
 * team's answer per movement. Read fresh on every load; the editor sends the
 * `updatedAt` it loaded with each save (lib/actions/show-requests.ts).
 */
export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage('canManageRequests');

  const { id } = await params;
  const request = await getRequestForAdmin(id);
  if (!request) notFound();

  return (
    <div className="container mx-auto py-8 px-4">
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink href="/admin">Admin</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbLink href="/admin/requests">Show requests</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{request.school || request.directorName || 'Request'}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <RequestEditor request={request} />
    </div>
  );
}
