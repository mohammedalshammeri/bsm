'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';

const schema = z.object({
  name: z.string().min(2, 'الاسم قصير'),
  phone: z.string().min(10, 'رقم الجوال غير صحيح'),
  password: z.string().min(6, 'كلمة المرور قصيرة'),
  businessName: z.string().min(2, 'اسم النشاط التجاري مطلوب'),
  city: z.string().optional(),
});
type F = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register, handleSubmit, formState: { errors } } = useForm<F>({ resolver: zodResolver(schema) });
  const { setAuth } = useAuthStore();
  const router = useRouter();
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(data: F) {
    setLoading(true); setServerError('');
    try {
      await authApi.register(data);
      const res = await authApi.login(data.phone, data.password);
      setAuth(res.user, res.accessToken, res.refreshToken);
      router.replace('/dashboard');
    } catch (e: any) {
      const msg = e.response?.data?.message;
      setServerError(Array.isArray(msg) ? msg.join('، ') : msg ?? 'حدث خطأ');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-xl">B</span>
          </div>
          <h1 className="text-xl font-bold text-gray-800">إنشاء حساب تاجر</h1>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {[
            { name: 'name', label: 'الاسم الكامل' },
            { name: 'businessName', label: 'اسم النشاط التجاري' },
            { name: 'city', label: 'المدينة (اختياري)' },
          ].map(({ name, label }) => (
            <div key={name}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
              <input {...register(name as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              {errors[name as keyof F] && (
                <p className="text-xs text-red-500 mt-1">{errors[name as keyof F]?.message as string}</p>
              )}
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">رقم الجوال</label>
            <input {...register('phone')} placeholder="05xxxxxxxx" dir="ltr"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">كلمة المرور</label>
            <input {...register('password')} type="password"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>}
          </div>

          {serverError && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {serverError}
            </p>
          )}

          <button type="submit" disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-60">
            {loading ? 'جارٍ إنشاء الحساب...' : 'إنشاء الحساب'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          لديك حساب؟{' '}
          <Link href="/login" className="text-emerald-600 font-medium hover:underline">تسجيل الدخول</Link>
        </p>
      </div>
    </div>
  );
}
