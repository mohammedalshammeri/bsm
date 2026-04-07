'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { merchantWalletApi } from '@/lib/api';
import { PageSpinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import Pagination from '@/components/ui/Pagination';
import { format } from 'date-fns';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

const withdrawSchema = z.object({
  amount: z.number().min(10, 'الحد الأدنى 10 ر.س'),
  paymentMethod: z.enum(['BANK_TRANSFER', 'STC_PAY', 'URPAY']),
  accountNumber: z.string().min(5, 'رقم الحساب مطلوب'),
  iban: z.string().optional(),
});
type WF = z.infer<typeof withdrawSchema>;

export default function WalletPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);

  const { data: wallet, isLoading } = useQuery({
    queryKey: ['merchant-wallet'],
    queryFn: () => merchantWalletApi.get(),
  });

  const { data: txData, isLoading: loadingTx } = useQuery({
    queryKey: ['merchant-transactions', page],
    queryFn: () => merchantWalletApi.transactions({ page, limit: 15 }),
  });

  const { register, handleSubmit, formState: { errors }, reset } = useForm<WF>({
    resolver: zodResolver(withdrawSchema),
    defaultValues: { paymentMethod: 'BANK_TRANSFER' },
  });

  const withdrawMut = useMutation({
    mutationFn: (data: WF) => merchantWalletApi.requestWithdrawal(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['merchant-wallet'] });
      qc.invalidateQueries({ queryKey: ['merchant-transactions'] });
      setShowModal(false); reset();
    },
  });

  const txVariant = (type: string): any =>
    type === 'CREDIT' ? 'success' : type === 'DEBIT' ? 'danger' : 'default';

  if (isLoading) return <PageSpinner />;

  const transactions: any[] = txData?.data ?? [];
  const total: number = txData?.total ?? 0;

  return (
    <div className="space-y-6">
      {/* Balance card */}
      <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-2xl p-6 text-white flex items-start justify-between">
        <div>
          <p className="text-emerald-100 text-sm">الرصيد المتاح</p>
          <p className="text-4xl font-bold mt-1">{(wallet?.balance ?? 0).toFixed(2)}</p>
          <p className="text-emerald-200 text-sm mt-0.5">ريال سعودي</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="bg-white text-emerald-600 font-medium text-sm px-4 py-2 rounded-lg hover:bg-emerald-50 transition-colors">
          طلب سحب
        </button>
      </div>

      {/* Transactions */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">سجل المعاملات</h3>
        </div>
        {loadingTx ? (
          <PageSpinner />
        ) : transactions.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-10">لا توجد معاملات</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['النوع', 'الوصف', 'المبلغ', 'الرصيد بعد', 'التاريخ'].map((h) => (
                      <th key={h} className="px-4 py-3 text-right text-xs font-medium text-gray-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {transactions.map((tx: any) => (
                    <tr key={tx.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <Badge variant={txVariant(tx.type)}>
                          {tx.type === 'CREDIT' ? 'إضافة' : tx.type === 'DEBIT' ? 'خصم' : tx.type}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{tx.description ?? '—'}</td>
                      <td className={`px-4 py-3 font-medium ${tx.type === 'CREDIT' ? 'text-green-600' : 'text-red-600'}`}>
                        {tx.type === 'CREDIT' ? '+' : '-'}{tx.amount} ر.س
                      </td>
                      <td className="px-4 py-3 text-gray-600">{tx.balanceAfter} ر.س</td>
                      <td className="px-4 py-3 text-gray-500">
                        {format(new Date(tx.createdAt), 'dd/MM/yyyy HH:mm')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-4">
              <Pagination page={page} total={total} limit={15} onPage={setPage} />
            </div>
          </>
        )}
      </div>

      {/* Withdrawal modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-bold text-gray-800 mb-5">طلب سحب رصيد</h3>
            <form onSubmit={handleSubmit((d) => withdrawMut.mutate(d))} className="space-y-4">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">المبلغ (ر.س)</label>
                <input {...register('amount', { valueAsNumber: true })} type="number" min="10"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
                {errors.amount && <p className="text-xs text-red-500 mt-1">{errors.amount.message}</p>}
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">طريقة الاستلام</label>
                <select {...register('paymentMethod')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="BANK_TRANSFER">تحويل بنكي</option>
                  <option value="STC_PAY">STC Pay</option>
                  <option value="URPAY">UrPay</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">رقم الحساب / المحفظة</label>
                <input {...register('accountNumber')} dir="ltr"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
                {errors.accountNumber && <p className="text-xs text-red-500 mt-1">{errors.accountNumber.message}</p>}
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">IBAN (اختياري)</label>
                <input {...register('iban')} dir="ltr"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              {withdrawMut.isError && (
                <p className="text-xs text-red-500">{(withdrawMut.error as any)?.response?.data?.message ?? 'حدث خطأ'}</p>
              )}
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 border border-gray-300 rounded-lg py-2 text-sm hover:bg-gray-50">إلغاء</button>
                <button type="submit" disabled={withdrawMut.isPending}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg py-2 text-sm disabled:opacity-60">
                  {withdrawMut.isPending ? 'جارٍ...' : 'إرسال'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
