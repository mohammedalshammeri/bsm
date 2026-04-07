'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '@/lib/api';
import { PageSpinner } from '@/components/ui/Spinner';
import { orderStatusBadge } from '@/components/ui/Badge';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';

export default function OrderDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const qc = useQueryClient();

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', params.id],
    queryFn: () => ordersApi.get(params.id),
  });

  const assignMutation = useMutation({
    mutationFn: ({ driverId }: { driverId: string }) => ordersApi.assignDriver(params.id, driverId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['order', params.id] }),
  });

  if (isLoading) return <PageSpinner />;
  if (!order) return <div className="text-center py-10 text-gray-500">الطلب غير موجود</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700">
        <ArrowRight size={16} />
        رجوع
      </button>

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800">طلب #{order.orderNumber}</h2>
        {orderStatusBadge(order.status)}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
          <h3 className="font-semibold text-gray-700">معلومات الطلب</h3>
          <Row label="التاجر" value={order.merchant?.businessName} />
          <Row label="المبلغ الكلي" value={`${order.totalAmount} ر.س`} />
          <Row label="رسوم التوصيل" value={`${order.deliveryFee} ر.س`} />
          <Row label="الدفع عند الاستلام" value={order.isCOD ? `${order.codAmount} ر.س` : 'لا'} />
          <Row label="حالة الدفع" value={order.paymentStatus} />
          <Row label="التاريخ" value={format(new Date(order.createdAt), 'dd/MM/yyyy HH:mm', { locale: ar })} />
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
          <h3 className="font-semibold text-gray-700">معلومات التسليم</h3>
          <Row label="اسم المستلم" value={order.recipientName} />
          <Row label="جوال المستلم" value={order.recipientPhone} />
          <Row label="العنوان" value={order.dropoffAddress} />
          <Row label="السائق" value={order.driver?.user?.name ?? 'غير مخصص'} />
        </div>
      </div>

      {order.statusHistory?.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-700 mb-3">سجل الحالات</h3>
          <div className="space-y-2">
            {order.statusHistory.map((h: any) => (
              <div key={h.id} className="flex items-center justify-between text-sm py-2 border-b border-gray-50 last:border-0">
                <span>{orderStatusBadge(h.status)}</span>
                <span className="text-gray-400 text-xs">
                  {format(new Date(h.changedAt), 'dd/MM/yyyy HH:mm', { locale: ar })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="text-gray-800 font-medium">{value ?? '—'}</span>
    </div>
  );
}
