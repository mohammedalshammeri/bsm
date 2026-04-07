'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rewardsApi } from '@/lib/api';
import { PageSpinner } from '@/components/ui/Spinner';
import { Plus, Pencil, Trash2 } from 'lucide-react';

export default function RewardsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['rewards'], queryFn: () => rewardsApi.list({}), staleTime: 60000 });

  const [modal, setModal] = useState(false);
  const [editItem, setEditItem] = useState<any | null>(null);
  const [form, setForm] = useState({ name: '', minOrdersPerMonth: '', bonusAmount: '', description: '' });

  const createMutation = useMutation({
    mutationFn: (data: any) => rewardsApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['rewards'] }); closeModal(); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => rewardsApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['rewards'] }); closeModal(); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => rewardsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rewards'] }),
  });

  function openCreate() {
    setEditItem(null);
    setForm({ name: '', minOrdersPerMonth: '', bonusAmount: '', description: '' });
    setModal(true);
  }

  function openEdit(item: any) {
    setEditItem(item);
    setForm({ name: item.name, minOrdersPerMonth: item.minOrdersPerMonth, bonusAmount: item.bonusAmount, description: item.description ?? '' });
    setModal(true);
  }

  function closeModal() { setModal(false); setEditItem(null); }

  function handleSave() {
    const payload = { name: form.name, minOrdersPerMonth: Number(form.minOrdersPerMonth), bonusAmount: Number(form.bonusAmount), description: form.description || null };
    if (editItem) updateMutation.mutate({ id: editItem.id, data: payload });
    else createMutation.mutate(payload);
  }

  const tiers = data?.data ?? data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800">شرائح المكافآت</h2>
        <button
          onClick={openCreate}
          className="flex items-center gap-1.5 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          <Plus size={15} /> شريحة جديدة
        </button>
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
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الحد الأدنى للطلبات (شهري)</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">مكافأة إضافية</th>
                  <th className="text-right px-5 py-3 font-medium text-gray-500">الوصف</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {tiers.map((t: any) => (
                  <tr key={t.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-5 py-3 font-medium text-gray-800">{t.name}</td>
                    <td className="px-5 py-3 text-gray-700">{t.minOrdersPerMonth} طلب</td>
                    <td className="px-5 py-3 font-semibold text-green-600">{t.bonusAmount} ر.س</td>
                    <td className="px-5 py-3 text-gray-500 text-xs max-w-xs truncate">{t.description ?? '—'}</td>
                    <td className="px-5 py-3 flex gap-3">
                      <button onClick={() => openEdit(t)} className="text-blue-600 hover:text-blue-700">
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => { if (confirm('حذف هذه الشريحة؟')) deleteMutation.mutate(t.id); }}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
                {tiers.length === 0 && (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-400">لا توجد شرائح</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-96 shadow-xl">
            <h3 className="font-bold text-gray-800 mb-4">{editItem ? 'تعديل شريحة' : 'شريحة جديدة'}</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">الاسم</label>
                <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">الحد الأدنى للطلبات (شهري)</label>
                <input type="number" value={form.minOrdersPerMonth} onChange={(e) => setForm((f) => ({ ...f, minOrdersPerMonth: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">مكافأة إضافية (ر.س)</label>
                <input type="number" value={form.bonusAmount} onChange={(e) => setForm((f) => ({ ...f, bonusAmount: e.target.value }))} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">الوصف (اختياري)</label>
                <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button
                onClick={handleSave}
                disabled={createMutation.isPending || updateMutation.isPending || !form.name || !form.minOrdersPerMonth || !form.bonusAmount}
                className="flex-1 bg-blue-600 text-white rounded-lg py-2 text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {editItem ? 'حفظ' : 'إنشاء'}
              </button>
              <button onClick={closeModal} className="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2 text-sm hover:bg-gray-50">
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
