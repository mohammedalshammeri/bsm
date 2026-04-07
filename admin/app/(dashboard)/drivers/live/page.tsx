'use client';
import { useQuery } from '@tanstack/react-query';
import { driversApi } from '@/lib/api';
import { PageSpinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { RefreshCw } from 'lucide-react';

export default function LiveDriversPage() {
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['live-drivers'],
    queryFn: driversApi.live,
    refetchInterval: 30000,
    staleTime: 0,
  });

  const drivers = data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800">السائقون الحيون</h2>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 disabled:opacity-50"
        >
          <RefreshCw size={15} className={isFetching ? 'animate-spin' : ''} />
          تحديث
        </button>
      </div>
      <p className="text-sm text-gray-500">يتم التحديث تلقائياً كل 30 ثانية</p>

      <div className="bg-white rounded-xl border border-gray-200">
        {isLoading ? (
          <div className="p-8"><PageSpinner /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الاسم</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الجوال</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الحالة</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">خط العرض</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">خط الطول</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">آخر تحديث</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الطلب الحالي</th>
                </tr>
              </thead>
              <tbody>
                {drivers.map((d: any) => (
                  <tr key={d.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-5 py-3 font-medium text-gray-800">{d.user?.name}</td>
                    <td className="px-5 py-3 font-mono text-xs text-gray-600">{d.user?.phone}</td>
                    <td className="px-5 py-3">
                      <Badge variant={d.isOnline ? 'success' : 'default'}>
                        {d.isOnline ? 'أونلاين' : 'أوفلاين'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-gray-600">
                      {d.currentLat?.toFixed(6) ?? '—'}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-gray-600">
                      {d.currentLng?.toFixed(6) ?? '—'}
                    </td>
                    <td className="px-5 py-3 text-gray-400 text-xs">
                      {d.lastLocationAt
                        ? format(new Date(d.lastLocationAt), 'HH:mm:ss', { locale: ar })
                        : '—'}
                    </td>
                    <td className="px-5 py-3 text-gray-600">
                      {d.activeOrder?.orderNumber
                        ? <span className="font-mono text-xs text-blue-600">{d.activeOrder.orderNumber}</span>
                        : <span className="text-gray-400">—</span>}
                    </td>
                  </tr>
                ))}
                {drivers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-8 text-center text-gray-400">
                      لا يوجد سائقون أونلاين حالياً
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        <div className="px-5 py-3 border-t border-gray-100 text-xs text-gray-400">
          إجمالي: {drivers.length} سائق نشط
        </div>
      </div>
    </div>
  );
}
