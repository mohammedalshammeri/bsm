'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pricingApi } from '@/lib/api';
import { PageSpinner } from '@/components/ui/Spinner';
import { Plus, Pencil, Trash2 } from 'lucide-react';

export default function PricingPage() {
  const qc = useQueryClient();

  const rulesQ = useQuery({ queryKey: ['pricing-rules'], queryFn: pricingApi.getRules, staleTime: 60000 });
  const zonesQ = useQuery({ queryKey: ['pricing-zones'], queryFn: pricingApi.getZones, staleTime: 60000 });
  const surgeQ = useQuery({ queryKey: ['surge'], queryFn: pricingApi.getSurge, staleTime: 60000 });

  const [editingRule, setEditingRule] = useState<any | null>(null);
  const [editForm, setEditForm] = useState<Record<string, any>>({});

  const [zoneModal, setZoneModal] = useState(false);
  const [zoneForm, setZoneForm] = useState({ name: '', baseFee: '', perKmFee: '', minDistance: '', maxDistance: '' });
  const [editingZone, setEditingZone] = useState<any | null>(null);

  const [surgeModal, setSurgeModal] = useState(false);
  const [surgeForm, setSurgeForm] = useState({ name: '', multiplier: '', startHour: '', endHour: '', daysOfWeek: '' });

  const updateRuleMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => pricingApi.updateRule(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pricing-rules'] }); setEditingRule(null); },
  });

  const createZoneMutation = useMutation({
    mutationFn: (data: any) => pricingApi.createZone(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pricing-zones'] }); setZoneModal(false); setZoneForm({ name: '', baseFee: '', perKmFee: '', minDistance: '', maxDistance: '' }); },
  });

  const updateZoneMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => pricingApi.updateZone(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pricing-zones'] }); setEditingZone(null); },
  });

  const createSurgeMutation = useMutation({
    mutationFn: (data: any) => pricingApi.createSurge(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['surge'] }); setSurgeModal(false); },
  });

  if (rulesQ.isLoading || zonesQ.isLoading) return <PageSpinner />;

  const rules = rulesQ.data ?? [];
  const zones = zonesQ.data ?? [];
  const surges = surgeQ.data ?? [];

  function openEditRule(rule: any) {
    setEditingRule(rule);
    setEditForm({ baseFee: rule.baseFee, perKmFee: rule.perKmFee, minFee: rule.minFee, maxFee: rule.maxFee });
  }

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-bold text-gray-800">التسعير والمناطق</h2>

      {/* Pricing Rules */}
      <section>
        <h3 className="font-semibold text-gray-700 mb-3">قواعد التسعير</h3>
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-right px-5 py-3 font-medium text-gray-500">النوع</th>
                <th className="text-right px-5 py-3 font-medium text-gray-500">الرسوم الأساسية</th>
                <th className="text-right px-5 py-3 font-medium text-gray-500">لكل كم</th>
                <th className="text-right px-5 py-3 font-medium text-gray-500">الحد الأدنى</th>
                <th className="text-right px-5 py-3 font-medium text-gray-500">الحد الأقصى</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {rules.map((r: any) => (
                <tr key={r.id} className="border-b border-gray-50">
                  <td className="px-5 py-3 text-gray-800 font-medium">{r.vehicleType}</td>
                  <td className="px-5 py-3 text-gray-700">{r.baseFee} ر.س</td>
                  <td className="px-5 py-3 text-gray-700">{r.perKmFee} ر.س</td>
                  <td className="px-5 py-3 text-gray-700">{r.minFee} ر.س</td>
                  <td className="px-5 py-3 text-gray-700">{r.maxFee ?? '—'} ر.س</td>
                  <td className="px-5 py-3">
                    <button onClick={() => openEditRule(r)} className="text-blue-600 hover:text-blue-700">
                      <Pencil size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Zones */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-700">المناطق</h3>
          <button
            onClick={() => setZoneModal(true)}
            className="flex items-center gap-1.5 bg-blue-600 text-white text-sm px-3 py-1.5 rounded-lg hover:bg-blue-700"
          >
            <Plus size={15} /> منطقة جديدة
          </button>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-right px-5 py-3 font-medium text-gray-500">الاسم</th>
                <th className="text-right px-5 py-3 font-medium text-gray-500">الرسوم الأساسية</th>
                <th className="text-right px-5 py-3 font-medium text-gray-500">لكل كم</th>
                <th className="text-right px-5 py-3 font-medium text-gray-500">نطاق المسافة</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {zones.map((z: any) => (
                <tr key={z.id} className="border-b border-gray-50">
                  <td className="px-5 py-3 text-gray-800">{z.name}</td>
                  <td className="px-5 py-3 text-gray-700">{z.baseFee} ر.س</td>
                  <td className="px-5 py-3 text-gray-700">{z.perKmFee} ر.س</td>
                  <td className="px-5 py-3 text-gray-600">
                    {z.minDistance ?? 0} — {z.maxDistance ?? '∞'} كم
                  </td>
                  <td className="px-5 py-3">
                    <button
                      onClick={() => { setEditingZone(z); setZoneForm({ name: z.name, baseFee: z.baseFee, perKmFee: z.perKmFee, minDistance: z.minDistance ?? '', maxDistance: z.maxDistance ?? '' }); setZoneModal(true); }}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Pencil size={15} />
                    </button>
                  </td>
                </tr>
              ))}
              {zones.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-6 text-center text-gray-400">لا توجد مناطق</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Surge pricing */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-700">التسعير الديناميكي (Surge)</h3>
          <button
            onClick={() => setSurgeModal(true)}
            className="flex items-center gap-1.5 bg-blue-600 text-white text-sm px-3 py-1.5 rounded-lg hover:bg-blue-700"
          >
            <Plus size={15} /> إضافة surge
          </button>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-right px-5 py-3 font-medium text-gray-500">الاسم</th>
                <th className="text-right px-5 py-3 font-medium text-gray-500">المضاعف</th>
                <th className="text-right px-5 py-3 font-medium text-gray-500">الوقت</th>
                <th className="text-right px-5 py-3 font-medium text-gray-500">الأيام</th>
              </tr>
            </thead>
            <tbody>
              {surges.map((s: any) => (
                <tr key={s.id} className="border-b border-gray-50">
                  <td className="px-5 py-3 text-gray-800">{s.name}</td>
                  <td className="px-5 py-3 text-gray-700">x{s.multiplier}</td>
                  <td className="px-5 py-3 text-gray-600">{s.startHour}:00 — {s.endHour}:00</td>
                  <td className="px-5 py-3 text-gray-600">{s.daysOfWeek?.join(', ') ?? 'كل الأيام'}</td>
                </tr>
              ))}
              {surges.length === 0 && (
                <tr><td colSpan={4} className="px-5 py-6 text-center text-gray-400">لا يوجد surge مفعل</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Edit Rule Modal */}
      {editingRule && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-96 shadow-xl">
            <h3 className="font-bold text-gray-800 mb-4">تعديل: {editingRule.vehicleType}</h3>
            {(['baseFee', 'perKmFee', 'minFee', 'maxFee'] as const).map((field) => (
              <div key={field} className="mb-3">
                <label className="block text-xs text-gray-500 mb-1">{field}</label>
                <input
                  type="number"
                  value={editForm[field] ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, [field]: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            ))}
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => updateRuleMutation.mutate({ id: editingRule.id, data: editForm })}
                disabled={updateRuleMutation.isPending}
                className="flex-1 bg-blue-600 text-white rounded-lg py-2 text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                حفظ
              </button>
              <button onClick={() => setEditingRule(null)} className="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2 text-sm">
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Zone Modal */}
      {zoneModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-96 shadow-xl">
            <h3 className="font-bold text-gray-800 mb-4">{editingZone ? 'تعديل منطقة' : 'منطقة جديدة'}</h3>
            {(['name', 'baseFee', 'perKmFee', 'minDistance', 'maxDistance'] as const).map((field) => (
              <div key={field} className="mb-3">
                <label className="block text-xs text-gray-500 mb-1">{field}</label>
                <input
                  type={field === 'name' ? 'text' : 'number'}
                  value={zoneForm[field]}
                  onChange={(e) => setZoneForm((f) => ({ ...f, [field]: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            ))}
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => {
                  const payload = { name: zoneForm.name, baseFee: Number(zoneForm.baseFee), perKmFee: Number(zoneForm.perKmFee), minDistance: Number(zoneForm.minDistance), maxDistance: zoneForm.maxDistance ? Number(zoneForm.maxDistance) : null };
                  if (editingZone) updateZoneMutation.mutate({ id: editingZone.id, data: payload });
                  else createZoneMutation.mutate(payload);
                }}
                disabled={createZoneMutation.isPending || updateZoneMutation.isPending}
                className="flex-1 bg-blue-600 text-white rounded-lg py-2 text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {editingZone ? 'حفظ' : 'إنشاء'}
              </button>
              <button onClick={() => { setZoneModal(false); setEditingZone(null); }} className="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2 text-sm">
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Surge Modal */}
      {surgeModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-96 shadow-xl">
            <h3 className="font-bold text-gray-800 mb-4">Surge جديد</h3>
            {(['name', 'multiplier', 'startHour', 'endHour', 'daysOfWeek'] as const).map((field) => (
              <div key={field} className="mb-3">
                <label className="block text-xs text-gray-500 mb-1">{field}</label>
                <input
                  type={field === 'name' || field === 'daysOfWeek' ? 'text' : 'number'}
                  placeholder={field === 'daysOfWeek' ? 'مثلاً: 5,6' : ''}
                  value={surgeForm[field]}
                  onChange={(e) => setSurgeForm((f) => ({ ...f, [field]: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            ))}
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => createSurgeMutation.mutate({ name: surgeForm.name, multiplier: Number(surgeForm.multiplier), startHour: Number(surgeForm.startHour), endHour: Number(surgeForm.endHour), daysOfWeek: surgeForm.daysOfWeek ? surgeForm.daysOfWeek.split(',').map(Number) : null })}
                disabled={createSurgeMutation.isPending}
                className="flex-1 bg-blue-600 text-white rounded-lg py-2 text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                إنشاء
              </button>
              <button onClick={() => setSurgeModal(false)} className="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2 text-sm">
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
