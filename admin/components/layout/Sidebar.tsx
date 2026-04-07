'use client';
import Link from 'next/link';
import {
  LayoutDashboard,
  Package,
  Users,
  Store,
  Wallet,
  BarChart3,
  MapPin,
  DollarSign,
  Gift,
  RotateCcw,
  MessageSquare,
} from 'lucide-react';

const nav = [
  { href: '/dashboard', label: 'الرئيسية', icon: LayoutDashboard },
  { href: '/orders', label: 'الطلبات', icon: Package },
  { href: '/drivers', label: 'السائقون', icon: Users },
  { href: '/drivers/live', label: 'السائقون الحيون', icon: MapPin },
  { href: '/merchants', label: 'التجار', icon: Store },
  { href: '/withdrawals', label: 'طلبات السحب', icon: Wallet },
  { href: '/pricing', label: 'التسعير والمناطق', icon: DollarSign },
  { href: '/rewards', label: 'شرائح المكافآت', icon: Gift },
  { href: '/return-requests', label: 'طلبات الإرجاع', icon: RotateCcw },
  { href: '/reports', label: 'التقارير', icon: BarChart3 },
];

export default function Sidebar({ currentPath }: { currentPath: string }) {
  return (
    <aside className="w-60 shrink-0 bg-slate-900 text-white flex flex-col">
      <div className="px-6 py-5 border-b border-slate-700">
        <h1 className="text-lg font-bold">BSM Delivery</h1>
        <p className="text-xs text-slate-400 mt-0.5">لوحة التحكم</p>
      </div>
      <nav className="flex-1 overflow-y-auto py-4">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = currentPath === href || (href !== '/dashboard' && currentPath.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-5 py-2.5 text-sm transition-colors ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
