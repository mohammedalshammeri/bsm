'use client';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { merchantOrdersApi, recipientApi } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';

const schema = z.object({
  recipientPhone: z.string().min(10, 'رقم الجوال غير صحيح'),
  recipientName: z.string().min(2, 'اسم المستلم مطلوب'),
  pickupAddress: z.string().min(5, 'العنوان مطلوب'),
  dropoffAddress: z.string().min(5, 'العنوان مطلوب'),
  description: z.string().optional(),
  weight: z.number().min(0.1, 'الوزن مطلوب').optional(),
  cod: z.number().min(0).optional(),
  paymentMethod: z.enum(['CASH', 'ONLINE', 'SOFTPOS']),
});
type F = z.infer<typeof schema>;

export default function NewOrderPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [quote, setQuote] = useState<any>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [serverError, setServerError] = useState('');

  const { register, handleSubmit, formState: { errors }, watch, setValue } = useForm<F>({
    resolver: zodResolver(schema),
    defaultValues: { paymentMethod: 'CASH', cod: 0 },
  });

  const createMut = useMutation({
    mutationFn: (data: F) => merchantOrdersApi.create(data),
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: ['merchant-orders'] });
      router.push(`/orders/${order.id}`);
    },
    onError: (e: any) => setServerError(e.response?.data?.message ?? 'حدث خطأ'),
  });

  async function lookupRecipient() {
    const phone = watch('recipientPhone');
    if (!phone || phone.length < 10) return;
    setLookingUp(true);
    try {
      const res = await recipientApi.get(phone);
      if (res?.name) setValue('recipientName', res.name);
    } catch {}
    setLookingUp(false);
  }

  async function getQuote() {
    const { pickupAddress, dropoffAddress, weight } = watch();
    if (!pickupAddress || !dropoffAddress) return;
    setLoadingQuote(true);
    try {
      const res = await merchantOrdersApi.quote({ pickupAddress, dropoffAddress, weight });
      setQuote(res);
    } catch {}
    setLoadingQuote(false);
  }

  async function onSubmit(data: F) {
    setServerError('');
    createMut.mutate(data);
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-4">
        <Link href="/orders" className="text-sm text-gray-500 hover:text-gray-700">← العودة</Link>
        <h2 className="text-lg font-bold text-gray-800 mt-1">إنشاء طلب جديد</h2>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Recipient */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h3 className="font-semibold text-gray-700">بيانات المستلم</h3>
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-xs text-gray-500 mb-1 block">رقم الجوال</label>
              <input {...register('recipientPhone')} placeholder="05xxxxxxxx" dir="ltr"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              {errors.recipientPhone && <p className="text-xs text-red-500 mt-1">{errors.recipientPhone.message}</p>}
            </div>
            <button type="button" onClick={lookupRecipient} disabled={lookingUp}
              className="self-end px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm disabled:opacity-60">
              {lookingUp ? '...' : 'بحث'}
            </button>
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">اسم المستلم</label>
            <input {...register('recipientName')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            {errors.recipientName && <p className="text-xs text-red-500 mt-1">{errors.recipientName.message}</p>}
          </div>
        </div>

        {/* Addresses */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h3 className="font-semibold text-gray-700">العناوين</h3>
          {[
            { name: 'pickupAddress', label: 'عنوان الاستلام (من)' },
            { name: 'dropoffAddress', label: 'عنوان التسليم (إلى)' },
          ].map(({ name, label }) => (
            <div key={name}>
              <label className="text-xs text-gray-500 mb-1 block">{label}</label>
              <input {...register(name as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              {errors[name as keyof F] && <p className="text-xs text-red-500 mt-1">{(errors[name as keyof F] as any)?.message}</p>}
            </div>
          ))}
        </div>

        {/* Package */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h3 className="font-semibold text-gray-700">تفاصيل الشحنة</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">الوزن (كجم)</label>
              <input {...register('weight', { valueAsNumber: true })} type="number" step="0.1" min="0.1"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">مبلغ الاسترداد (COD)</label>
              <input {...register('cod', { valueAsNumber: true })} type="number" min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">طريقة الدفع</label>
            <select {...register('paymentMethod')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500">
              <option value="CASH">نقدي</option>
              <option value="ONLINE">إلكتروني</option>
              <option value="SOFTPOS">SoftPOS / بطاقة</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">وصف الطرد (اختياري)</label>
            <textarea {...register('description')} rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
        </div>

        {/* Quote */}
        <div className="flex items-center gap-3">
          <button type="button" onClick={getQuote} disabled={loadingQuote}
            className="px-4 py-2 border border-emerald-600 text-emerald-600 rounded-lg text-sm hover:bg-emerald-50 disabled:opacity-60">
            {loadingQuote ? 'جارٍ الحساب...' : 'احسب السعر'}
          </button>
          {quote && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2 text-sm text-emerald-800 font-medium">
              تكلفة التوصيل: {quote.price} ر.س {quote.eta ? `(ETA: ${quote.eta})` : ''}
            </div>
          )}
        </div>

        {serverError && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{serverError}</p>
        )}

        <button type="submit" disabled={createMut.isPending}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-3 rounded-xl transition-colors disabled:opacity-60 text-sm">
          {createMut.isPending ? 'جارٍ إنشاء الطلب...' : 'تأكيد وإنشاء الطلب'}
        </button>
      </form>
    </div>
  );
}
