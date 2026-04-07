'use client';
import { useQuery } from '@tanstack/react-query';
import { merchantOrdersApi } from '@/lib/api';
import { orderStatusBadge } from '@/components/ui/Badge';
import { PageSpinner } from '@/components/ui/Spinner';
import Pagination from '@/components/ui/Pagination';
import { format } from 'date-fns';
import Link from 'next/link';
import { useState } from 'react';

const STATUSES = ['', 'PENDING', 'ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED', 'RETURNED'];
const STATUS_LABELS: Record<string, string> = {
  '': 'الكل', PENDING: 'معلق', ASSIGNED: 'مخصص', IN_TRANSIT: 'في الطريق',
  DELIVERED: 'مسلّم', CANCELLED: 'ملغي', RETURNED: 'مرتجع',
};

export default function OrdersPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['merchant-orders', { page, status, search }],
    queryFn: () => merchantOrdersApi.list({ page, limit: 15, status: status || undefined, search: search || undefined }),
  });

  const orders: any[] = data?.data ?? [];
  const total: number = data?.total ?? 0;

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
        <div className="flex gap-2 flex-wrap">
          {STATUSES.map((s) => (
            <button key={s} onClick={() => { setStatus(s); setPage(1); }}
              className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${s === status ? 'bg-emerald-600 text-white border-emerald-600' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}>
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setSearch(searchInput); setPage(1); }} className="flex gap-2 mr-auto">
          <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
            placeholder="بحث برقم التتبع أو اسم العميل" dir="rtl"
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 w-64" />
          <button type="submit"
            className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700">بحث</button>
        </form>
        <Link href="/orders/new"
          className="px-4 py-1.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 whitespace-nowrap">+ طلب جديد</Link>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200">
        {isLoading ? (
          <PageSpinner />
        ) : orders.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-12">لا توجد طلبات</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['رقم التتبع', 'المستلم', 'العنوان', 'المبلغ (COD)', 'الحالة', 'التاريخ', ''].map((h) => (
                      <th key={h} className="px-4 py-3 text-right text-xs font-medium text-gray-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {orders.map((o: any) => (
                    <tr key={o.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-800">
                        #{o.trackingNumber ?? o.id.slice(-8)}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{o.recipientName}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs max-w-[160px] truncate">{o.dropoffAddress}</td>
                      <td className="px-4 py-3 text-gray-600">{o.cod ? `${o.cod} ر.س` : '—'}</td>
                      <td className="px-4 py-3">{orderStatusBadge(o.status)}</td>
                      <td className="px-4 py-3 text-gray-500">
                        {o.createdAt ? format(new Date(o.createdAt), 'dd/MM/yyyy') : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/orders/${o.id}`} className="text-emerald-600 hover:underline text-xs">تفاصيل</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-4">
              <Pagination page={page} total={total} limit={15} onPage={setPage} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
