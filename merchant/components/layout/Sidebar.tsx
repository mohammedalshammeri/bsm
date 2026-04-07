'use client';
import Link from 'next/link';
import {
  LayoutDashboard, Package, PlusCircle, Wallet, Key, LogOut, Store,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';

const nav = [
  { href: '/dashboard', label: 'الرئيسية', icon: LayoutDashboard },
  { href: '/orders', label: 'طلباتي', icon: Package },
  { href: '/orders/new', label: 'طلب جديد', icon: PlusCircle },
  { href: '/wallet', label: 'المحفظة', icon: Wallet },
  { href: '/api-settings', label: 'إعدادات API', icon: Key },
];

export default function Sidebar({ currentPath }: { currentPath: string }) {
  const { user, clearAuth, refreshToken } = useAuthStore();
  const router = useRouter();

  async function handleLogout() {
    if (refreshToken) await authApi.logout(refreshToken).catch(() => {});
    clearAuth();
    router.replace('/login');
  }

  return (
    <aside className="w-60 shrink-0 bg-white border-l border-gray-200 flex flex-col">
      <div className="px-6 py-5 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
            <Store size={16} className="text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-gray-800">BSM Delivery</h1>
            <p className="text-xs text-gray-500 truncate max-w-[120px]">{user?.businessName ?? user?.name}</p>
          </div>
        </div>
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
                  ? 'bg-emerald-50 text-emerald-700 font-medium border-r-2 border-emerald-600'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-800'
              }`}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-gray-100 p-4">
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-600 transition-colors w-full"
        >
          <LogOut size={16} /> تسجيل الخروج
        </button>
      </div>
    </aside>
  );
}
