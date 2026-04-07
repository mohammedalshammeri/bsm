'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { withdrawalsApi } from '@/lib/api';
import { PageSpinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import Pagination from '@/components/ui/Pagination';
import { CheckCircle, XCircle, CreditCard } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

const STATUSES = [
  { value: '', label: 'جميع الحالات' },
  { value: 'PENDING', label: 'معلق' },
  { value: 'APPROVED', label: 'موافق' },
  { value: 'REJECTED', label: 'مرفوض' },
  { value: 'PAID', label: 'مدفوع' },
];

function wBadge(status: string) {
  const map: Record<string, any> = {
    PENDING: 'warning', APPROVED: 'info', REJECTED: 'danger', PAID: 'success',
  };
  const labels: Record<string, string> = {
    PENDING: 'معلق', APPROVED: 'موافق', REJECTED: 'مرفوض', PAID: 'مدفوع',
  };
  return <Badge variant={map[status] ?? 'default'}>{labels[status] ?? status}</Badge>;
}

export default function WithdrawalsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [rejectModal, setRejectModal] = useState<{ id: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['withdrawals', page, status],
    queryFn: () => withdrawalsApi.list({ page, limit: 20, status: status || undefined }),
    staleTime: 30000,
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => withdrawalsApi.approve(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['withdrawals'] }),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => withdrawalsApi.reject(id, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['withdrawals'] }); setRejectModal(null); setRejectReason(''); },
  });

  const paidMutation = useMutation({
    mutationFn: (id: string) => withdrawalsApi.markPaid(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['withdrawals'] }),
  });

  const withdrawals = data?.data ?? [];
  const total = data?.meta?.total ?? 0;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800">طلبات السحب</h2>

      <div className="flex gap-3">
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
                  <th className="text-right px-5 py-3 font-medium text-gray-500">السائق</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">المبلغ</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">طريقة الدفع</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">رقم الحساب</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الحالة</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">التاريخ</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {withdrawals.map((w: any) => (
                  <tr key={w.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-5 py-3 text-gray-800">{w.driver?.user?.name}</td>
                    <td className="px-5 py-3 font-semibold text-gray-800">{w.amount} ر.س</td>
                    <td className="px-5 py-3 text-gray-600">{w.paymentMethod}</td>
                    <td className="px-5 py-3 font-mono text-xs text-gray-600">{w.accountNumber ?? '—'}</td>
                    <td className="px-5 py-3">{wBadge(w.status)}</td>
                    <td className="px-5 py-3 text-gray-400 text-xs">
                      {format(new Date(w.createdAt), 'dd/MM/yyyy HH:mm', { locale: ar })}
                    </td>
                    <td className="px-5 py-3 flex gap-2">
                      {w.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => approveMutation.mutate(w.id)}
                            className="flex items-center gap-1 text-green-600 hover:text-green-700 text-xs"
                          >
                            <CheckCircle size={14} /> موافقة
                          </button>
                          <button
                            onClick={() => setRejectModal({ id: w.id })}
                            className="flex items-center gap-1 text-red-600 hover:text-red-700 text-xs"
                          >
                            <XCircle size={14} /> رفض
                          </button>
                        </>
                      )}
                      {w.status === 'APPROVED' && (
                        <button
                          onClick={() => paidMutation.mutate(w.id)}
                          className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-xs"
                        >
                          <CreditCard size={14} /> تم الدفع
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {withdrawals.length === 0 && (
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

      {rejectModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-96 shadow-xl">
            <h3 className="font-bold text-gray-800 mb-3">سبب الرفض</h3>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="اكتب سبب الرفض..."
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
            />
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => rejectMutation.mutate({ id: rejectModal.id, reason: rejectReason })}
                disabled={rejectMutation.isPending || !rejectReason.trim()}
                className="flex-1 bg-red-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-red-700 disabled:opacity-50"
              >
                رفض
              </button>
              <button
                onClick={() => { setRejectModal(null); setRejectReason(''); }}
                className="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2 text-sm hover:bg-gray-50"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
