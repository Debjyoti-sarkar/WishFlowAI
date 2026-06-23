import React from 'react';
import { Logo } from '@/components/shared/logo';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#070B18] text-white p-4">
      {/* Background elements */}
      <div className="absolute inset-0 grid-pattern opacity-30 pointer-events-none" />
      <div className="absolute top-1/3 left-1/3 w-80 h-80 bg-violet-600/10 rounded-full blur-3xl animate-pulse-slow pointer-events-none" />
      <div className="absolute bottom-1/3 right-1/3 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse-slow pointer-events-none" />

      {/* Auth Card wrapper */}
      <div className="w-full max-w-md relative z-10 space-y-6">
        {/* Centered logo */}
        <div className="flex justify-center">
          <Logo />
        </div>
        
        {/* Auth form child */}
        <div className="glass-card rounded-3xl border border-slate-800 bg-slate-950/80 p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-white/5" />
          {children}
        </div>
      </div>
    </div>
  );
}
