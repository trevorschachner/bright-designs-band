'use client';

import AdminTable, { ColumnDef } from '@/components/features/admin/AdminTable';
import { Show } from '@/lib/types/shows';
import { deleteShow, previewDeleteShow } from '@/lib/actions/shows';
import { deleteShowDetail } from './delete-show-detail';

const columns: ColumnDef<Show>[] = [
  {
    header: 'Title',
    accessorKey: 'title',
    sortable: true,
  },
  {
    header: 'Order',
    accessorKey: 'displayOrder',
    sortable: true,
  },
  {
    header: 'Year',
    accessorKey: 'year',
    sortable: true,
  },
  {
    header: 'Difficulty',
    accessorKey: 'difficulty',
    sortable: true,
  },
  {
    header: 'Featured',
    accessorKey: 'featured',
    sortable: true,
    cell: (row) => (row.featured ? 'Yes' : 'No'),
  },
];

async function describeShowDelete(id: number) {
  try {
    return deleteShowDetail(await previewDeleteShow(id));
  } catch {
    return deleteShowDetail({ ok: false, error: 'failed' });
  }
}

export default function ShowsTable() {
  return (
    <AdminTable<Show>
      endpoint="/api/shows"
      listQuery="admin=true"
      columns={columns}
      resourceName="shows"
      onDelete={deleteShow}
      describeDelete={describeShowDelete}
    />
  );
}
