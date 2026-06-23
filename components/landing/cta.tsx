'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';

export const CTA: React.FC = () => {
  return (
    <section className="relative py-32 bg-[#070B18] overflow-hidden border-t border-slate-900">
      {/* Background patterns */}
      <div className="absolute inset-0 grid-pattern opacity-30 pointer-events-none" />

      {/* Floating glow effects */}
      <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[400px] h-[400px] bg-violet-600/10 rounded-full blur-3xl opacity-70 pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-[400px] h-[400px] bg-pink-500/10 rounded-full blur-3xl opacity-70 pointer-events-none" style={{ animationDelay: '-3s' }} />

      {/* Floating Confetti particles using Framer Motion */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
        {[...Array(12)].map((_, i) => {
          const colors = ['bg-violet-500', 'bg-pink-500', 'bg-blue-400', 'bg-amber-400', 'bg-emerald-400'];
          const randomColor = colors[i % colors.length];
          const leftPos = `${(i * 9) + 5}%`;
          const delay = i * 0.4;
          const size = i % 2 === 0 ? 'h-2 w-2 rounded-full' : 'h-2.5 w-1.5 rotate-45';
          
          return (
            <motion.div
              key={i}
              className={`absolute opacity-75 ${randomColor} ${size}`}
              style={{ left: leftPos, bottom: '-5%' }}
              animate={{
                y: ['0vh', '-105vh'],
                x: [0, i % 2 === 0 ? 30 : -30],
                rotate: [0, 360],
              }}
              transition={{
                repeat: Infinity,
                duration: 6 + (i % 3),
                delay: delay,
                ease: 'linear',
              }}
            />
          );
        })}
      </div>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 relative">
        <div className="glass-card rounded-3xl border border-violet-500/25 bg-gradient-to-br from-violet-950/20 via-slate-950/50 to-pink-955/10 p-10 sm:p-16 text-center shadow-2xl relative overflow-hidden">
          
          {/* Subtle light reflect */}
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          
          <div className="max-w-2xl mx-auto space-y-6 relative z-10">
            
            <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-tr from-violet-650 to-pink-550 flex items-center justify-center text-white shadow-lg shadow-violet-600/20 animate-bounce">
              <Sparkles className="h-6 w-6" />
            </div>

            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-100 tracking-tight leading-tight">
              Make every birthday<br />feel remembered.
            </h2>
            
            <p className="text-slate-400 font-medium text-base sm:text-lg max-w-md mx-auto">
              Set up your first automated birthday message in minutes. Let AI manage details while you maintain connections.
            </p>

            {/* Buttons */}
            <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-6">
              <Link
                href="/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-600/20 hover:shadow-violet-600/35 transition-all duration-200"
              >
                Start for free
              </Link>
              <Link
                href="/dashboard"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 px-6 py-3.5 text-sm font-semibold text-slate-300 hover:text-white transition-all duration-200"
              >
                Explore dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <p className="text-xs text-slate-500 font-medium tracking-wide pt-4">
              Free plan includes up to 10 contacts • No credit card details needed
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
