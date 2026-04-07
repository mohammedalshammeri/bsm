'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { merchantOrdersApi } from '@/lib/api';
import { orderStatusBadge } from '@/components/ui/Badge';
import { PageSpinner } from '@/components/ui/Spinner';
import { format } from 'date-fns';
import Link from 'next/link';
import { useState } from 'react';
import { use } from 'react';

const STEPS = [
  { key: 'PENDING', label: 'معلق' },
  { key: 'ASSIGNED', label: 'مخصص' },
  { key: 'PICKED_UP', label: 'تم الاستلام' },
  { key: 'IN_TRANSIT', label: 'في الطريق' },
  { key: 'DELIVERED', label: 'تم التسليم' },
];

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const [returnReason, setReturnReason] = useState('');
  const [showReturn, setShowReturn] = useState(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ['merchant-order', id],
    queryFn: () => merchantOrdersApi.get(id),
  });

  const cancelMut = useMutation({
    mutationFn: () => merchantOrdersApi.cancel(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['merchant-order', id] }),
  });

  const returnMut = useMutation({
    mutationFn: () => merchantOrdersApi.requestReturn(id, returnReason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['merchant-order', id] }); setShowReturn(false); },
  });

  if (isLoading) return <PageSpinner />;
  if (!order) return <p className="text-gray-500 text-center py-20">الطلب غير موجood</p>;

  const statusIdx = STEPS.findIndex((s) => s.key === order.status);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href="/orders" className="text-sm text-gray-500 hover:text-gray-700">← العودة للطلبات</Link>
          <h2 className="text-lg font-bold text-gray-800 mt-1">
            طلب #{order.trackingNumber ?? order.id.slice(-8)}
          </h2>
        </div>
        <div className="flex gap-2">
          {['PENDING', 'ASSIGNED'].includes(order.status) && (
            <button onClick={() => cancelMut.mutate()}
              disabled={cancelMut.isPending}
              className="px-3 py-1.5 text-sm border border-red-200 text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-60">
              إلغاء الطلب
            </button>
          )}
          {order.status === 'DELIVERED' && (
            <button onClick={() => setShowReturn(true)}
              className="px-3 py-1.5 text-sm border border-orange-200 text-orange-600 rounded-lg hover:bg-orange-50">
              طلب إرجاع
            </button>
          )}
        </div>
      </div>

      {/* Status track */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-800 mb-4">تتبع الطلب</h3>
        <div className="flex items-center gap-0 overflow-x-auto">
          {STEPS.map((step, i) => {
            const done = i <= statusIdx;
            const current = i === statusIdx;
            return (
              <div key={step.key} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${done ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-gray-200 text-gray-400'} ${current ? 'ring-2 ring-emerald-300 ring-offset-1' : ''}`}>
                    {done ? '✓' : i + 1}
                  </div>
                  <span className={`text-xs mt-1 whitespace-nowrap ${done ? 'text-emerald-700 font-medium' : 'text-gray-400'}`}>{step.label}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`h-0.5 w-10 sm:w-16 mx-1 mb-4 ${i < statusIdx ? 'bg-emerald-500' : 'bg-gray-200'}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Details grid */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          ['الحالة', orderStatusBadge(order.status)],
          ['تاريخ الإنشاء', format(new Date(order.createdAt), 'dd/MM/yyyy HH:mm')],
          ['المستلم', order.recipientName],
          ['جوال المستلم', order.recipientPhone],
          ['عنوان الاستلام', order.pickupAddress],
          ['عنوان التسليم', order.dropoffAddress],
          ['مبلغ COD', order.cod ? `${order.cod} ر.س` : '—'],
          ['طريقة الدفع', order.paymentMethod ?? '—'],
          ['الوصف', order.description ?? '—'],
        ].map(([label, value]) => (
          <div key={label as string}>
            <p className="text-xs text-gray-500 mb-0.5">{label}</p>
            <div className="text-sm text-gray-800">{value}</div>
          </div>
        ))}
      </div>

      {/* Return requests */}
      {order.returnRequests?.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-3">طلبات الإرجاع</h3>
          {order.returnRequests.map((r: any) => (
            <div key={r.id} className="flex items-center justify-between text-sm py-2 border-b border-gray-50 last:border-0">
              <span className="text-gray-600">{r.reason}</span>
              {orderStatusBadge(r.status)}
            </div>
          ))}
        </div>
      )}

      {/* Return modal */}
      {showReturn && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-bold text-gray-800 mb-4">طلب إرجاع</h3>
            <textarea
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              placeholder="سبب الإرجاع..."
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
            <div className="flex gap-2 mt-4">
              <button onClick={() => setShowReturn(false)}
                className="flex-1 border border-gray-300 rounded-lg py-2 text-sm hover:bg-gray-50">إلغاء</button>
              <button onClick={() => returnMut.mutate()}
                disabled={!returnReason.trim() || returnMut.isPending}
                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg py-2 text-sm disabled:opacity-60">
                {returnMut.isPending ? 'جارٍ...' : 'إرسال'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
