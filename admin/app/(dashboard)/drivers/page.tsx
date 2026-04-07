'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { driversApi } from '@/lib/api';
import { PageSpinner } from '@/components/ui/Spinner';
import { driverStatusBadge } from '@/components/ui/Badge';
import Pagination from '@/components/ui/Pagination';
import { CheckCircle, XCircle, ToggleLeft, ToggleRight, ChevronDown } from 'lucide-react';

const STATUSES = [
  { value: '', label: 'جميع الحالات' },
  { value: 'PENDING', label: 'في الانتظار' },
  { value: 'APPROVED', label: 'مفعل' },
  { value: 'REJECTED', label: 'مرفوض' },
  { value: 'SUSPENDED', label: 'موقوف' },
];

export default function DriversPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [rejectModal, setRejectModal] = useState<{ id: string; name: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['drivers', page, status],
    queryFn: () => driversApi.list({ page, limit: 20, status: status || undefined }),
    staleTime: 30000,
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, s, reason }: { id: string; s: string; reason?: string }) =>
      driversApi.review(id, s, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['drivers'] }); setRejectModal(null); setRejectReason(''); },
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => driversApi.toggle(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['drivers'] }),
  });

  const drivers = data?.data ?? [];
  const total = data?.meta?.total ?? 0;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800">السائقون</h2>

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
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الاسم</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الجوال</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">المركبة</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الحالة</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">مفعل</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">التقييم</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {drivers.map((d: any) => (
                  <tr key={d.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-5 py-3 text-gray-800 font-medium">{d.user?.name}</td>
                    <td className="px-5 py-3 text-gray-600 font-mono text-xs">{d.user?.phone}</td>
                    <td className="px-5 py-3 text-gray-600">{d.vehicleType} — {d.vehiclePlate}</td>
                    <td className="px-5 py-3">{driverStatusBadge(d.approvalStatus)}</td>
                    <td className="px-5 py-3">
                      <button onClick={() => toggleMutation.mutate(d.id)}>
                        {d.isAvailable
                          ? <ToggleRight size={22} className="text-green-500" />
                          : <ToggleLeft size={22} className="text-gray-400" />}
                      </button>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{d.rating?.toFixed(1) ?? '—'}</td>
                    <td className="px-5 py-3 flex gap-2">
                      {d.approvalStatus === 'PENDING' && (
                        <>
                          <button
                            onClick={() => reviewMutation.mutate({ id: d.id, s: 'APPROVED' })}
                            className="flex items-center gap-1 text-green-600 hover:text-green-700 text-xs font-medium"
                          >
                            <CheckCircle size={15} /> قبول
                          </button>
                          <button
                            onClick={() => setRejectModal({ id: d.id, name: d.user?.name })}
                            className="flex items-center gap-1 text-red-600 hover:text-red-700 text-xs font-medium"
                          >
                            <XCircle size={15} /> رفض
                          </button>
                        </>
                      )}
                      {d.approvalStatus === 'APPROVED' && (
                        <button
                          onClick={() => setRejectModal({ id: d.id, name: d.user?.name })}
                          className="flex items-center gap-1 text-red-600 hover:text-red-700 text-xs font-medium"
                        >
                          <XCircle size={15} /> تعليق
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {drivers.length === 0 && (
                  <tr><td colSpan={7} className="px-5 py-8 text-center text-gray-400">لا توجد سائقون</td></tr>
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
            <h3 className="font-bold text-gray-800 mb-2">رفض / تعليق: {rejectModal.name}</h3>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="سبب الرفض..."
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mt-2 focus:outline-none focus:ring-2 focus:ring-red-400"
            />
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => reviewMutation.mutate({ id: rejectModal.id, s: 'REJECTED', reason: rejectReason })}
                disabled={reviewMutation.isPending}
                className="flex-1 bg-red-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-red-700 disabled:opacity-50"
              >
                رفض نهائي
              </button>
              <button
                onClick={() => reviewMutation.mutate({ id: rejectModal.id, s: 'SUSPENDED', reason: rejectReason })}
                disabled={reviewMutation.isPending}
                className="flex-1 bg-orange-500 text-white rounded-lg py-2 text-sm font-medium hover:bg-orange-600 disabled:opacity-50"
              >
                تعليق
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
