'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ordersApi } from '@/lib/api';
import { PageSpinner } from '@/components/ui/Spinner';
import { orderStatusBadge } from '@/components/ui/Badge';
import Pagination from '@/components/ui/Pagination';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import Link from 'next/link';
import { Search } from 'lucide-react';

const STATUSES = [
  { value: '', label: 'جميع الحالات' },
  { value: 'PENDING', label: 'معلق' },
  { value: 'ASSIGNED', label: 'مخصص' },
  { value: 'IN_TRANSIT', label: 'في الطريق' },
  { value: 'DELIVERED', label: 'تم التسليم' },
  { value: 'FAILED_DELIVERY', label: 'فشل التسليم' },
  { value: 'CANCELLED', label: 'ملغي' },
];

export default function OrdersPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['orders', page, status, search],
    queryFn: () => ordersApi.list({ page, limit: 20, status: status || undefined, search: search || undefined }),
    staleTime: 30000,
  });

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  }

  const orders = data?.data ?? [];
  const total = data?.meta?.total ?? 0;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800">الطلبات</h2>

      <div className="flex flex-wrap gap-3 items-center">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="رقم الطلب أو اسم العميل..."
              className="border border-gray-300 rounded-lg pr-9 pl-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button type="submit" className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700">
            بحث
          </button>
        </form>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        {isLoading ? (
          <div className="p-8"><PageSpinner /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-right px-5 py-3 font-medium text-gray-500">رقم الطلب</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">التاجر</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">السائق</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">المبلغ</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الحالة</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">التاريخ</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {orders.map((o: any) => (
                  <tr key={o.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-5 py-3 font-mono text-xs text-blue-600">{o.orderNumber}</td>
                    <td className="px-5 py-3 text-gray-700">{o.merchant?.businessName ?? '—'}</td>
                    <td className="px-5 py-3 text-gray-600">{o.driver?.user?.name ?? 'غير مخصص'}</td>
                    <td className="px-5 py-3 text-gray-700">{o.totalAmount} ر.س</td>
                    <td className="px-5 py-3">{orderStatusBadge(o.status)}</td>
                    <td className="px-5 py-3 text-gray-400 text-xs">
                      {format(new Date(o.createdAt), 'dd/MM/yyyy HH:mm', { locale: ar })}
                    </td>
                    <td className="px-5 py-3">
                      <Link href={`/orders/${o.id}`} className="text-blue-600 hover:underline text-xs">
                        تفاصيل
                      </Link>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr><td colSpan={7} className="px-5 py-8 text-center text-gray-400">لا توجد طلبات</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        <div className="px-5 py-3 border-t border-gray-100">
          <Pagination page={page} total={total} limit={20} onPage={setPage} />
        </div>
      </div>
    </div>
  );
}
