'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { merchantApiSettingsApi } from '@/lib/api';
import { PageSpinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import Pagination from '@/components/ui/Pagination';
import { format } from 'date-fns';
import { useState } from 'react';
import { Copy, RefreshCw, CheckCircle } from 'lucide-react';

const WEBHOOK_EVENTS = [
  { value: 'order.created', label: 'إنشاء طلب جديد' },
  { value: 'order.assigned', label: 'تخصيص السائق' },
  { value: 'order.picked_up', label: 'استلام الشحنة' },
  { value: 'order.in_transit', label: 'في الطريق' },
  { value: 'order.delivered', label: 'تم التسليم' },
  { value: 'order.failed', label: 'فشل التسليم' },
  { value: 'order.returned', label: 'إرجاع الشحنة' },
  { value: 'order.cancelled', label: 'إلغاء الطلب' },
];

export default function ApiSettingsPage() {
  const qc = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [logsPage, setLogsPage] = useState(1);

  const { data: settings, isLoading } = useQuery<any>({
    queryKey: ['merchant-api-settings'],
    queryFn: () => merchantApiSettingsApi.get(),
    onSuccess: (d: any) => {
      if (d?.webhookUrl) setWebhookUrl(d.webhookUrl);
      if (d?.webhookEvents?.length) setSelectedEvents(d.webhookEvents);
    },
  } as any);

  const { data: logsData } = useQuery({
    queryKey: ['webhook-logs', logsPage],
    queryFn: () => merchantApiSettingsApi.webhookLogs({ page: logsPage, limit: 10 }),
  });

  const regenMut = useMutation({
    mutationFn: () => merchantApiSettingsApi.regenerateKey(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['merchant-api-settings'] }),
  });

  const webhookMut = useMutation({
    mutationFn: () => merchantApiSettingsApi.configureWebhook({ url: webhookUrl, events: selectedEvents }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['merchant-api-settings'] }),
  });

  function copyKey() {
    navigator.clipboard.writeText((settings as any)?.apiKey ?? '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function toggleEvent(ev: string) {
    setSelectedEvents((prev) =>
      prev.includes(ev) ? prev.filter((e) => e !== ev) : [...prev, ev]
    );
  }

  if (isLoading) return <PageSpinner />;

  const logs: any[] = logsData?.data ?? [];
  const logsTotal: number = logsData?.total ?? 0;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* API Key */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-800 mb-4">مفتاح API</h3>
        <div className="flex items-center gap-2 bg-gray-100 rounded-lg px-3 py-2">
          <code className="flex-1 text-sm text-gray-700 font-mono break-all" dir="ltr">
            {(settings as any)?.apiKey ?? 'لا يوجد مفتاح'}
          </code>
          <button onClick={copyKey}
            className="p-1.5 hover:bg-gray-200 rounded text-gray-500" title="نسخ">
            {copied ? <CheckCircle size={16} className="text-green-600" /> : <Copy size={16} />}
          </button>
        </div>
        <div className="flex items-center justify-between mt-3">
          <p className="text-xs text-gray-500">استخدم هذا المفتاح في طلبات API الخاصة بك</p>
          <button onClick={() => {
            if (confirm('هل أنت متأكد من إعادة توليد المفتاح؟ المفتاح القديم سيُلغى فوراً.')) {
              regenMut.mutate();
            }
          }} disabled={regenMut.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-red-200 text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-60">
            <RefreshCw size={12} />
            {regenMut.isPending ? 'جارٍ...' : 'إعادة توليد المفتاح'}
          </button>
        </div>
      </div>

      {/* Webhook config */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h3 className="font-semibold text-gray-800">إعدادات Webhook</h3>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">رابط Webhook</label>
          <input value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)}
            placeholder="https://yoursite.com/api/webhook" dir="ltr"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-2">الأحداث</p>
          <div className="grid grid-cols-2 gap-2">
            {WEBHOOK_EVENTS.map((ev) => (
              <label key={ev.value} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input type="checkbox" checked={selectedEvents.includes(ev.value)}
                  onChange={() => toggleEvent(ev.value)}
                  className="w-4 h-4 rounded accent-emerald-600" />
                {ev.label}
              </label>
            ))}
          </div>
        </div>
        <button onClick={() => webhookMut.mutate()} disabled={webhookMut.isPending || !webhookUrl}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded-lg disabled:opacity-60 transition-colors">
          {webhookMut.isPending ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}
        </button>
        {webhookMut.isSuccess && <p className="text-xs text-green-600">تم الحفظ بنجاح</p>}
      </div>

      {/* Webhook logs */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">سجل Webhook</h3>
        </div>
        {logs.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-8">لا يوجد سجل</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['الحدث', 'الرابط', 'الحالة', 'التاريخ'].map((h) => (
                      <th key={h} className="px-4 py-3 text-right text-xs font-medium text-gray-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {logs.map((log: any) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-gray-700">{log.event}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs max-w-[180px] truncate" dir="ltr">{log.url}</td>
                      <td className="px-4 py-3">
                        <Badge variant={log.statusCode >= 200 && log.statusCode < 300 ? 'success' : 'danger'}>
                          {log.statusCode ?? 'خطأ'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {format(new Date(log.createdAt), 'dd/MM HH:mm')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-4">
              <Pagination page={logsPage} total={logsTotal} limit={10} onPage={setLogsPage} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
