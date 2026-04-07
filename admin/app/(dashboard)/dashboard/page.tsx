'use client';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi, ordersApi } from '@/lib/api';
import StatsCard from '@/components/ui/StatsCard';
import { PageSpinner } from '@/components/ui/Spinner';
import { orderStatusBadge } from '@/components/ui/Badge';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

export default function DashboardPage() {
  const stats = useQuery({ queryKey: ['dashboard-stats'], queryFn: dashboardApi.getStats, staleTime: 60000 });
  const recentOrders = useQuery({ queryKey: ['recent-orders'], queryFn: () => ordersApi.list({ limit: 10, page: 1 }), staleTime: 30000 });

  if (stats.isLoading) return <PageSpinner />;

  const s = stats.data ?? {};

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-800">الرئيسية</h2>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="إجمالي الطلبات" value={s.totalOrders ?? '—'} color="blue" />
        <StatsCard title="طلبات اليوم" value={s.todayOrders ?? '—'} color="green" />
        <StatsCard title="السائقون النشطون" value={s.activeDrivers ?? '—'} color="purple" />
        <StatsCard title="الإيرادات (الشهر)" value={s.monthRevenue ? `${s.monthRevenue} ر.س` : '—'} color="yellow" />
        <StatsCard title="طلبات السحب المعلقة" value={s.pendingWithdrawals ?? '—'} color="red" />
        <StatsCard title="التجار النشطون" value={s.activeMerchants ?? '—'} color="blue" />
        <StatsCard title="طلبات الإرجاع الجديدة" value={s.pendingReturns ?? '—'} color="yellow" />
        <StatsCard title="معدل التسليم" value={s.deliveryRate ? `${s.deliveryRate}%` : '—'} color="green" />
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">آخر الطلبات</h3>
        </div>
        {recentOrders.isLoading ? (
          <div className="p-6"><PageSpinner /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-right px-5 py-3 font-medium text-gray-500">رقم الطلب</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">التاجر</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الحالة</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">المبلغ</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {(recentOrders.data?.data ?? []).map((o: any) => (
                  <tr key={o.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-5 py-3 font-mono text-xs text-blue-600">{o.orderNumber}</td>
                    <td className="px-5 py-3 text-gray-700">{o.merchant?.businessName ?? '—'}</td>
                    <td className="px-5 py-3">{orderStatusBadge(o.status)}</td>
                    <td className="px-5 py-3 text-gray-700">{o.totalAmount} ر.س</td>
                    <td className="px-5 py-3 text-gray-500">
                      {format(new Date(o.createdAt), 'dd MMM yyyy', { locale: ar })}
                    </td>
                  </tr>
                ))}
                {(recentOrders.data?.data ?? []).length === 0 && (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-400">لا توجد طلبات</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
