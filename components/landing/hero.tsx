'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Play, Calendar, Check, Send, Sparkles, MessageSquare, Mail, RefreshCw } from 'lucide-react';

export const Hero: React.FC = () => {
  const [typedText, setTypedText] = useState('');
  const fullText = "Happy Birthday Rahul! 🎂 Hope you have an awesome day playing retro console games and watching the Arsenal match! 🎮 Let's catch up and celebrate soon. Cheers!";

  useEffect(() => {
    let index = 0;
    const interval = setInterval(() => {
      setTypedText(fullText.slice(0, index));
      index++;
      if (index > fullText.length) {
        setTimeout(() => {
          index = 0;
        }, 3000); // Wait 3s before restarting
      }
    }, 45); // Typing speed
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="relative min-h-screen pt-32 pb-20 flex items-center overflow-hidden bg-bg-deep">
      {/* Background patterns */}
      <div className="absolute inset-0 grid-pattern opacity-40 pointer-events-none" />
      
      {/* Glowing orbs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 w-[500px] h-[500px] bg-violet-600/10 rounded-full blur-3xl animate-glow pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 w-[600px] h-[600px] bg-pink-500/10 rounded-full blur-3xl animate-glow pointer-events-none" style={{ animationDelay: '-4s' }} />
      <div className="absolute top-1/3 right-1/3 w-[300px] h-[300px] bg-blue-500/10 rounded-full blur-3xl animate-glow pointer-events-none" style={{ animationDelay: '-2s' }} />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Copy */}
          <div className="lg:col-span-6 space-y-8 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/5 px-3.5 py-1.5 text-xs font-semibold text-violet-400 shadow-inner"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Version 2.0: Now with agentic multi-channel delivery</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-100 leading-none"
            >
              Birthdays remembered.<br />
              <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-pink-500 bg-clip-text text-transparent">
                Messages made personal.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-base sm:text-lg md:text-xl text-slate-400 max-w-xl mx-auto lg:mx-0 leading-relaxed font-medium"
            >
              WishFlow AI uses intelligent automation to remember every birthday, craft meaningful messages, and deliver them exactly when they matter.
            </motion.p>

            {/* Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4"
            >
              <Link
                href="/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 px-7 py-4 text-base font-semibold text-white shadow-xl shadow-violet-600/25 hover:shadow-violet-600/40 transition-all duration-350 hover:-translate-y-0.5"
              >
                Start for free
              </Link>
              <Link
                href="#product"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 px-7 py-4 text-base font-semibold text-slate-300 hover:text-white transition-all duration-250 active:scale-98"
              >
                <Play className="h-4.5 w-4.5 fill-current" />
                Watch demo
              </Link>
            </motion.div>

            {/* Trust line */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="text-xs text-slate-500 font-medium tracking-wide"
            >
              No credit card required • Setup in under 2 minutes
            </motion.p>
          </div>

          {/* Right Column: Animated Mockup */}
          <div className="lg:col-span-6 relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative w-full max-w-[500px] mx-auto z-10"
            >
              {/* Outer Card Glass Container */}
              <div className="glass-card rounded-3xl p-6 border border-slate-800 shadow-2xl relative overflow-hidden bg-slate-950/80">
                {/* Simulated Glow Orb */}
                <div className="absolute top-0 right-0 w-36 h-36 bg-pink-500/10 rounded-full blur-2xl pointer-events-none" />

                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-900 pb-4 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center text-white font-bold text-sm shadow-md">
                      RS
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-200 text-sm">Rahul Sharma</h4>
                      <p className="text-xs text-slate-500">Family • Cousin</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/15">
                      Scheduled
                    </span>
                  </div>
                </div>

                {/* Body Details */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center bg-slate-900/40 border border-slate-900 p-3 rounded-xl">
                    <div className="flex items-center gap-2 text-slate-400 text-xs font-medium">
                      <Calendar className="h-4 w-4 text-violet-400" />
                      <span>Birthday: August 14</span>
                    </div>
                    <span className="text-xs font-bold text-violet-400">In 52 Days</span>
                  </div>

                  {/* Channel selections */}
                  <div className="flex gap-2.5">
                    <span className="flex items-center justify-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-400">
                      <Mail className="h-3.5 w-3.5" />
                      Email
                    </span>
                    <span className="flex items-center justify-center gap-1.5 bg-slate-900 border border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-400">
                      <Send className="h-3.5 w-3.5" />
                      Telegram
                    </span>
                    <span className="flex items-center justify-center gap-1.5 bg-violet-600/10 border border-violet-500/20 rounded-xl px-3 py-2 text-xs text-violet-400 font-semibold shadow-sm">
                      <MessageSquare className="h-3.5 w-3.5" />
                      WhatsApp
                    </span>
                  </div>

                  {/* AI Generation Box */}
                  <div className="bg-slate-900/90 rounded-2xl p-4 border border-slate-800 relative">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold tracking-wider text-violet-400 flex items-center gap-1 uppercase">
                        <Sparkles className="h-3 w-3 animate-spin" style={{ animationDuration: '4s' }} />
                        AI Draft Generated (Warm Tone)
                      </span>
                      <RefreshCw className="h-3 w-3 text-slate-500 cursor-pointer hover:text-slate-300 transition-colors" />
                    </div>
                    <div className="text-xs text-slate-300 leading-relaxed font-medium min-h-[72px]">
                      {typedText}
                      <span className="inline-block h-3.5 w-1.5 bg-violet-500 ml-0.5 animate-cursor align-middle" />
                    </div>
                  </div>
                </div>

                {/* Footer buttons */}
                <div className="flex justify-between items-center mt-5 pt-4 border-t border-slate-900">
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-600" />
                    Synced with Google Calendar
                  </span>
                  <div className="flex gap-2">
                    <button className="text-xs font-semibold text-slate-400 hover:text-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-900">Edit</button>
                    <button className="text-xs font-semibold bg-violet-600 text-white px-3.5 py-1.5 rounded-lg shadow-md hover:bg-violet-500">Approve</button>
                  </div>
                </div>
              </div>

              {/* Floating Cards around Mockup */}
              {/* Card 1: Message generated */}
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }}
                className="absolute -top-6 -left-10 glass-card bg-slate-950/90 border border-slate-800 rounded-xl p-3 flex items-center gap-2.5 shadow-xl pointer-events-none"
              >
                <div className="h-7 w-7 rounded-lg bg-pink-500/10 flex items-center justify-center text-pink-400">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-slate-200">Message Crafted</h5>
                  <p className="text-[10px] text-slate-500">Customized by relationship</p>
                </div>
              </motion.div>

              {/* Card 2: Synced */}
              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ repeat: Infinity, duration: 6, ease: 'easeInOut', delay: 1 }}
                className="absolute -bottom-5 -left-8 glass-card bg-slate-950/90 border border-slate-850 rounded-xl p-3 flex items-center gap-2.5 shadow-xl pointer-events-none"
              >
                <div className="h-7 w-7 rounded-lg bg-violet-500/10 flex items-center justify-center text-violet-400">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-slate-200">Calendar Linked</h5>
                  <p className="text-[10px] text-slate-500">12 birthdays loaded</p>
                </div>
              </motion.div>

              {/* Card 3: Delivered */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 5.5, ease: 'easeInOut', delay: 0.5 }}
                className="absolute top-1/2 -right-12 glass-card bg-slate-950/90 border border-slate-800 rounded-xl p-3 flex items-center gap-2.5 shadow-xl pointer-events-none"
              >
                <div className="h-7 w-7 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                  <Check className="h-4 w-4" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-slate-200">Delivered</h5>
                  <p className="text-[10px] text-slate-500">Sent via WhatsApp bot</p>
                </div>
              </motion.div>
            </motion.div>

            {/* Decorative background glow behind mockup */}
            <div className="absolute inset-0 bg-gradient-to-tr from-violet-650/15 via-transparent to-pink-500/10 blur-xl rounded-full" />
          </div>

        </div>
      </div>
    </section>
  );
};
