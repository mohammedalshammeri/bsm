'use client';
import { useAuthStore } from '@/store/auth.store';
import { User } from 'lucide-react';

export default function Header({ title }: { title?: string }) {
  const { user } = useAuthStore();
  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6">
      {title && <h2 className="text-base font-semibold text-gray-800">{title}</h2>}
      <div className="flex items-center gap-2 mr-auto">
        <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
          <User size={16} className="text-emerald-700" />
        </div>
        <span className="text-sm text-gray-700">{user?.name}</span>
      </div>
    </header>
  );
}
