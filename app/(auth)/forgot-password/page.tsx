'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Mail, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';

const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

type ForgotPasswordSchemaType = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordSchemaType>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const onSubmit = async (data: ForgotPasswordSchemaType) => {
    setIsLoading(true);
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsLoading(false);
    setIsSubmitted(true);
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="space-y-1.5 text-center">
        <h2 className="text-2xl font-bold tracking-tight text-slate-100">Reset password</h2>
        <p className="text-xs sm:text-sm text-slate-400 font-semibold">
          {isSubmitted
            ? "We've sent you a reset link"
            : 'Enter your email to receive a password reset link'}
        </p>
      </div>

      {isSubmitted ? (
        <div className="space-y-6 text-center">
          <div className="flex justify-center">
            <div className="h-12 w-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 font-medium leading-relaxed">
            Check your inbox. We sent a secure link to reset your password. If you don't receive it in 2 minutes, check your spam folder.
          </p>
          <Link
            href="/login"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 py-3 text-sm font-semibold text-slate-200 hover:text-white transition-all duration-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to sign in
          </Link>
        </div>
      ) : (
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

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/10 hover:shadow-violet-600/25 transition-all duration-200 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
                Sending link...
              </>
            ) : (
              'Send reset link'
            )}
          </button>

          {/* Back button */}
          <div className="text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-350 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to sign in
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
