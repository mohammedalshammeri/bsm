'use client';
import { useQuery } from '@tanstack/react-query';
import { merchantDashboardApi, merchantOrdersApi } from '@/lib/api';
import StatsCard from '@/components/ui/StatsCard';
import { PageSpinner } from '@/components/ui/Spinner';
import { orderStatusBadge } from '@/components/ui/Badge';
import { format } from 'date-fns';
import Link from 'next/link';

export default function DashboardPage() {
  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['merchant-stats'],
    queryFn: () => merchantDashboardApi.getStats(),
  });

  const { data: ordersRes, isLoading: loadingOrders } = useQuery({
    queryKey: ['merchant-orders', { page: 1, limit: 5 }],
    queryFn: () => merchantOrdersApi.list({ page: 1, limit: 5 }),
  });

  if (loadingStats || loadingOrders) return <PageSpinner />;

  const s = stats ?? {};
  const orders: any[] = ordersRes?.data ?? [];

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard title="إجمالي الطلبات" value={s.totalOrders ?? 0} color="emerald" />
        <StatsCard title="طلبات اليوم" value={s.todayOrders ?? 0} color="blue" />
        <StatsCard title="قيد التنفيذ" value={s.pendingOrders ?? 0} color="yellow" />
        <StatsCard
          title="إجمالي المبيعات"
          value={`${(s.totalRevenue ?? 0).toFixed(2)} ر.س`}
          color="purple"
        />
      </div>

      {/* Recent orders */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">آخر الطلبات</h3>
          <Link href="/orders" className="text-sm text-emerald-600 hover:underline">عرض الكل</Link>
        </div>
        {orders.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-10">لا توجد طلبات حتى الآن</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {['رقم الطلب', 'العميل', 'المبلغ', 'الحالة', 'التاريخ', ''].map((h) => (
                    <th key={h} className="px-4 py-3 text-right text-xs font-medium text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map((o: any) => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800">#{o.trackingNumber ?? o.id.slice(-8)}</td>
                    <td className="px-4 py-3 text-gray-600">{o.recipientName}</td>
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
        )}
      </div>
    </div>
  );
}
