'use client';
import { useRouter } from 'next/navigation';
import { LogOut, User } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { authApi } from '@/lib/api';

export default function Header({ user }: { user: { name: string; role: string } }) {
  const router = useRouter();
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const refreshToken = useAuthStore((s) => s.refreshToken);

  async function handleLogout() {
    if (refreshToken) {
      await authApi.logout(refreshToken).catch(() => {});
    }
    clearAuth();
    router.replace('/login');
  }

  const roleLabel: Record<string, string> = {
    ADMIN: 'أدمن',
    SUPER_ADMIN: 'سوبر أدمن',
  };

  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
      <div />
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <User size={16} />
          <span className="font-medium">{user.name || 'Admin'}</span>
          <span className="text-xs bg-blue-100 text-blue-700 rounded px-2 py-0.5">
            {roleLabel[user.role] || user.role}
          </span>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600 transition-colors"
        >
          <LogOut size={16} />
          خروج
        </button>
      </div>
    </header>
  );
}
