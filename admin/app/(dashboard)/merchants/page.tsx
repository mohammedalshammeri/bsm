'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { merchantsApi } from '@/lib/api';
import { PageSpinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import Pagination from '@/components/ui/Pagination';
import { ToggleLeft, ToggleRight } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

export default function MerchantsPage() {
  const [page, setPage] = useState(1);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['merchants', page],
    queryFn: () => merchantsApi.list({ page, limit: 20 }),
    staleTime: 30000,
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => merchantsApi.toggle(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['merchants'] }),
  });

  const merchants = data?.data ?? [];
  const total = data?.meta?.total ?? 0;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800">التجار</h2>

      <div className="bg-white rounded-xl border border-gray-200">
        {isLoading ? (
          <div className="p-8"><PageSpinner /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-right px-5 py-3 font-medium text-gray-500">اسم النشاط</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">المالك</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الجوال</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">المدينة</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">إجمالي الطلبات</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الحالة</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">تاريخ التسجيل</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {merchants.map((m: any) => (
                  <tr key={m.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-5 py-3 font-medium text-gray-800">{m.businessName}</td>
                    <td className="px-5 py-3 text-gray-600">{m.user?.name}</td>
                    <td className="px-5 py-3 font-mono text-xs text-gray-600">{m.user?.phone}</td>
                    <td className="px-5 py-3 text-gray-600">{m.city ?? '—'}</td>
                    <td className="px-5 py-3 text-gray-700">{m._count?.orders ?? 0}</td>
                    <td className="px-5 py-3">
                      <Badge variant={m.isActive ? 'success' : 'default'}>
                        {m.isActive ? 'نشط' : 'موقوف'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-gray-400 text-xs">
                      {format(new Date(m.createdAt), 'dd/MM/yyyy', { locale: ar })}
                    </td>
                    <td className="px-5 py-3">
                      <button
                        onClick={() => toggleMutation.mutate(m.id)}
                        disabled={toggleMutation.isPending}
                        title={m.isActive ? 'إيقاف' : 'تفعيل'}
                      >
                        {m.isActive
                          ? <ToggleRight size={22} className="text-green-500" />
                          : <ToggleLeft size={22} className="text-gray-400" />}
                      </button>
                    </td>
                  </tr>
                ))}
                {merchants.length === 0 && (
                  <tr><td colSpan={8} className="px-5 py-8 text-center text-gray-400">لا يوجد تجار</td></tr>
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
