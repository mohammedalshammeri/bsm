'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { returnRequestsApi } from '@/lib/api';
import { PageSpinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import Pagination from '@/components/ui/Pagination';
import { CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

function rrBadge(status: string) {
  const map: Record<string, any> = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'danger' };
  const labels: Record<string, string> = { PENDING: 'معلق', APPROVED: 'موافق', REJECTED: 'مرفوض' };
  return <Badge variant={map[status] ?? 'default'}>{labels[status] ?? status}</Badge>;
}

export default function ReturnRequestsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['returns', page, status],
    queryFn: () => returnRequestsApi.list({ page, limit: 20, status: status || undefined }),
    staleTime: 30000,
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, s }: { id: string; s: 'APPROVED' | 'REJECTED' }) => returnRequestsApi.resolve(id, s),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['returns'] }),
  });

  const requests = data?.data ?? [];
  const total = data?.meta?.total ?? 0;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800">طلبات الإرجاع</h2>

      <div className="flex gap-3">
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">جميع الحالات</option>
          <option value="PENDING">معلق</option>
          <option value="APPROVED">موافق</option>
          <option value="REJECTED">مرفوض</option>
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
                  <th className="text-right px-5 py-3 font-medium text-gray-500">السبب</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الحالة</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">التاريخ</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {requests.map((r: any) => (
                  <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-5 py-3 font-mono text-xs text-blue-600">{r.order?.orderNumber}</td>
                    <td className="px-5 py-3 text-gray-700">{r.order?.merchant?.businessName ?? '—'}</td>
                    <td className="px-5 py-3 text-gray-600">{r.order?.driver?.user?.name ?? '—'}</td>
                    <td className="px-5 py-3 text-gray-600 max-w-xs truncate">{r.reason}</td>
                    <td className="px-5 py-3">{rrBadge(r.status)}</td>
                    <td className="px-5 py-3 text-gray-400 text-xs">
                      {format(new Date(r.createdAt), 'dd/MM/yyyy HH:mm', { locale: ar })}
                    </td>
                    <td className="px-5 py-3 flex gap-2">
                      {r.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => resolveMutation.mutate({ id: r.id, s: 'APPROVED' })}
                            className="flex items-center gap-1 text-green-600 hover:text-green-700 text-xs"
                          >
                            <CheckCircle size={14} /> موافقة
                          </button>
                          <button
                            onClick={() => resolveMutation.mutate({ id: r.id, s: 'REJECTED' })}
                            className="flex items-center gap-1 text-red-600 hover:text-red-700 text-xs"
                          >
                            <XCircle size={14} /> رفض
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {requests.length === 0 && (
                  <tr><td colSpan={7} className="px-5 py-8 text-center text-gray-400">لا توجد طلبات إرجاع</td></tr>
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
