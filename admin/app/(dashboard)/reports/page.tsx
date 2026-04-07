'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '@/lib/api';
import { PageSpinner } from '@/components/ui/Spinner';
import StatsCard from '@/components/ui/StatsCard';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, Legend,
} from 'recharts';

export default function ReportsPage() {
  const today = new Date();
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
  const fmt = (d: Date) => d.toISOString().split('T')[0];

  const [from, setFrom] = useState(fmt(thirtyDaysAgo));
  const [to, setTo] = useState(fmt(today));
  const [applied, setApplied] = useState({ from: fmt(thirtyDaysAgo), to: fmt(today) });

  const { data, isLoading } = useQuery({
    queryKey: ['reports', applied.from, applied.to],
    queryFn: () => reportsApi.get({ from: applied.from, to: applied.to }),
    staleTime: 60000,
  });

  const r = data ?? {};

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-800">التقارير والإحصائيات</h2>

      {/* Date filter */}
      <div className="flex items-center gap-3 flex-wrap">
        <div>
          <label className="block text-xs text-gray-500 mb-1">من</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">إلى</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <button
          onClick={() => setApplied({ from, to })}
          className="mt-4 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          تطبيق
        </button>
      </div>

      {isLoading ? (
        <PageSpinner />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard title="إجمالي الطلبات" value={r.totalOrders ?? '—'} color="blue" />
            <StatsCard title="الطلبات المكتملة" value={r.deliveredOrders ?? '—'} color="green" />
            <StatsCard title="الطلبات الملغاة" value={r.cancelledOrders ?? '—'} color="red" />
            <StatsCard title="إجمالي الإيرادات" value={r.totalRevenue ? `${r.totalRevenue.toFixed(2)} ر.س` : '—'} color="yellow" />
            <StatsCard title="متوسط قيمة الطلب" value={r.avgOrderValue ? `${r.avgOrderValue.toFixed(2)} ر.س` : '—'} color="purple" />
            <StatsCard title="معدل التسليم" value={r.deliveryRate ? `${r.deliveryRate.toFixed(1)}%` : '—'} color="green" />
            <StatsCard title="إجمالي رسوم التوصيل" value={r.totalDeliveryFees ? `${r.totalDeliveryFees.toFixed(2)} ر.س` : '—'} color="blue" />
            <StatsCard title="أفضل سائق" value={r.topDriver?.name ?? '—'} sub={r.topDriver?.orders ? `${r.topDriver.orders} طلب` : undefined} color="purple" />
          </div>

          {r.dailyOrders?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-700 mb-4">الطلبات اليومية</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={r.dailyOrders}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="orders" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {r.dailyRevenue?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-700 mb-4">الإيرادات اليومية</h3>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={r.dailyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} dot={false} name="الإيرادات (ر.س)" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {r.topMerchants?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-700 mb-4">أفضل التجار</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={r.topMerchants} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={120} />
                  <Tooltip />
                  <Bar dataKey="orders" fill="#8b5cf6" radius={[0, 4, 4, 0]} name="الطلبات" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}
    </div>
  );
}
