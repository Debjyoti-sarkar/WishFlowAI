'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth-store';
import { Lock, Mail, Loader2, AlertCircle } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginSchemaType = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading } = useAuthStore();
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginSchemaType>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginSchemaType) => {
    try {
      setAuthError(null);
      const success = await login(data.email, data.password);
      if (success) {
        router.push('/dashboard');
      } else {
        setAuthError('Invalid credentials. Please try again.');
      }
    } catch (err: any) {
      setAuthError(err.message || 'An unexpected error occurred.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="space-y-1.5 text-center">
        <h2 className="text-2xl font-bold tracking-tight text-slate-100">Welcome back</h2>
        <p className="text-xs sm:text-sm text-slate-400 font-semibold">Enter your details to access your dashboard</p>
      </div>

      {/* Error Banner */}
      {authError && (
        <div className="flex items-start gap-2 rounded-xl bg-red-500/10 border border-red-500/20 p-3 text-xs font-semibold text-red-400">
          <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
          <span>{authError}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Email */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address</label>
          <div className="relative">
            <Mail className="absolute left-3 top-3.5 h-4.5 w-4.5 text-slate-500" />
            <input
              type="email"
              disabled={isLoading}
              className={`w-full bg-slate-900/60 border rounded-xl py-3 pl-10 pr-4 text-sm text-slate-200 focus:outline-none transition-colors ${
                errors.email
                  ? 'border-red-500/60 focus:border-red-500'
                  : 'border-slate-800 focus:border-violet-500/80 focus:bg-slate-900'
              }`}
              placeholder="name@example.com"
              {...register('email')}
            />
          </div>
          {errors.email && (
            <p className="text-xs text-red-500 font-semibold">{errors.email.message}</p>
          )}
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Password</label>
            <Link
              href="/forgot-password"
              className="text-xs font-bold text-violet-400 hover:text-violet-300 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-3.5 h-4.5 w-4.5 text-slate-500" />
            <input
              type="password"
              disabled={isLoading}
              className={`w-full bg-slate-900/60 border rounded-xl py-3 pl-10 pr-4 text-sm text-slate-200 focus:outline-none transition-colors ${
                errors.password
                  ? 'border-red-500/60 focus:border-red-500'
                  : 'border-slate-800 focus:border-violet-500/80 focus:bg-slate-900'
              }`}
              placeholder="••••••••"
              {...register('password')}
            />
          </div>
          {errors.password && (
            <p className="text-xs text-red-500 font-semibold">{errors.password.message}</p>
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/10 hover:shadow-violet-600/25 transition-all duration-200 disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
              Signing in...
            </>
          ) : (
            'Sign in'
          )}
        </button>
      </form>

      {/* Footer link */}
      <p className="text-center text-xs font-semibold text-slate-450">
        Don't have an account?{' '}
        <Link href="/signup" className="text-violet-400 hover:text-violet-300 transition-colors font-bold">
          Create an account
        </Link>
      </p>
    </div>
  );
}
