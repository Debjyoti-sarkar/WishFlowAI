'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Clock, Calendar, MessageSquare, ShieldCheck, Zap } from 'lucide-react';

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  illustration: React.ReactNode;
}

export const Features: React.FC = () => {
  const features = [
    {
      icon: <Sparkles className="h-5 w-5 text-violet-400" />,
      title: 'AI Personalization',
      description: 'Generate messages that sound thoughtful, not robotic. Infuses personal context like hobbies and shared memories.',
      illustration: (
        <div className="relative h-20 w-full rounded-xl bg-slate-950/80 border border-slate-900 flex flex-col justify-center px-4 overflow-hidden">
          <div className="flex items-center gap-1.5 mb-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400">AI Engine</span>
          </div>
          <div className="text-[11px] text-slate-300 font-mono tracking-tight leading-normal">
            "Dear Amit, Happy birthday! Let's get that gym lift in..."
          </div>
          <div className="absolute right-3 bottom-3 h-5 w-5 rounded-md bg-violet-650/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
            <Sparkles className="h-3 w-3" />
          </div>
        </div>
      ),
    },
    {
      icon: <Clock className="h-5 w-5 text-pink-400" />,
      title: 'Smart Scheduling',
      description: 'Automatically prepare and schedule wishes in the right timezone. Never wake someone up too early or send too late.',
      illustration: (
        <div className="relative h-20 w-full rounded-xl bg-slate-950/80 border border-slate-900 flex items-center justify-center gap-5 overflow-hidden">
          <div className="flex flex-col items-center">
            <div className="h-10 w-10 rounded-full border-2 border-dashed border-pink-500/30 flex items-center justify-center relative">
              <div className="h-4 w-[2px] bg-pink-400 origin-bottom absolute top-1" />
              <div className="h-3 w-[2px] bg-pink-400 origin-left absolute top-5 left-5 rotate-90" />
            </div>
            <span className="text-[9px] font-semibold text-slate-500 mt-1.5">User Time</span>
          </div>
          <div className="text-slate-650 text-xs font-bold">→</div>
          <div className="flex flex-col items-center">
            <div className="h-10 w-10 rounded-xl bg-pink-500/10 border border-pink-500/25 flex items-center justify-center font-bold text-xs text-pink-400">
              09:00
            </div>
            <span className="text-[9px] font-semibold text-slate-400 mt-1.5">Scheduled</span>
          </div>
        </div>
      ),
    },
    {
      icon: <Calendar className="h-5 w-5 text-blue-400" />,
      title: 'Google Calendar Sync',
      description: 'Import birthdays and keep your calendar organized. Instantly scan contacts and update entries bidirectionally.',
      illustration: (
        <div className="relative h-20 w-full rounded-xl bg-slate-950/80 border border-slate-900 flex items-center justify-center gap-4 overflow-hidden">
          <div className="flex items-center gap-2 bg-blue-500/10 border border-blue-500/25 rounded-lg px-3 py-1.5 shadow-sm">
            <Calendar className="h-4 w-4 text-blue-400" />
            <span className="text-[10px] font-bold text-blue-300">Google Calendar</span>
          </div>
          <div className="text-blue-500 animate-pulse text-sm">⇆</div>
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-violet-500" />
            <span className="text-[10px] font-bold text-slate-300">WishFlow</span>
          </div>
        </div>
      ),
    },
    {
      icon: <MessageSquare className="h-5 w-5 text-emerald-400" />,
      title: 'Multi-Channel Delivery',
      description: 'Send through email, Telegram, and WhatsApp. Configure fallback channels to ensure messages reach them.',
      illustration: (
        <div className="relative h-20 w-full rounded-xl bg-slate-950/80 border border-slate-900 flex items-center justify-around px-4 overflow-hidden">
          <div className="flex flex-col items-center gap-1">
            <span className="h-8 w-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">@</span>
            <span className="text-[9px] font-bold text-slate-500">Email</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="h-8 w-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">▶</span>
            <span className="text-[9px] font-bold text-slate-500">Telegram</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="h-8 w-8 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-400">💬</span>
            <span className="text-[9px] font-bold text-slate-500">WhatsApp</span>
          </div>
        </div>
      ),
    },
    {
      icon: <ShieldCheck className="h-5 w-5 text-purple-400" />,
      title: 'Approval Workflow',
      description: 'Review, edit, approve, or fully automate every message. Stay in total control or let it run on autopilot.',
      illustration: (
        <div className="relative h-20 w-full rounded-xl bg-slate-950/80 border border-slate-900 flex items-center justify-center gap-3 overflow-hidden">
          <button className="text-[10px] font-bold text-slate-400 border border-slate-800 bg-slate-900 px-3 py-1.5 rounded-lg">
            Edit Draft
          </button>
          <button className="text-[10px] font-bold text-white bg-gradient-to-r from-violet-650 to-indigo-650 px-3.5 py-1.5 rounded-lg shadow-md shadow-violet-600/10 flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-450 animate-ping" />
            Approve
          </button>
        </div>
      ),
    },
    {
      icon: <Zap className="h-5 w-5 text-amber-400" />,
      title: 'Reliable Automation',
      description: 'Retries, delivery tracking, and secondary path fallbacks keep every scheduled birthday wish on track.',
      illustration: (
        <div className="relative h-20 w-full rounded-xl bg-slate-950/80 border border-slate-900 flex flex-col justify-center px-4 overflow-hidden">
          <div className="flex justify-between items-center text-[10px] text-slate-400 mb-1.5 font-bold">
            <span>whatsapp-api-retry</span>
            <span className="text-amber-400">Retrying (1/3)</span>
          </div>
          <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
            <div className="h-full w-2/3 bg-gradient-to-r from-amber-500 to-orange-500 rounded-full animate-pulse" />
          </div>
          <div className="text-[8px] text-slate-600 mt-1 font-semibold uppercase tracking-wider">
            Switching to Telegram fallback if fail
          </div>
        </div>
      ),
    },
  ];

  return (
    <section id="features" className="relative py-28 bg-bg-deep">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-violet-400">Core Capabilities</h2>
          <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight leading-tight">
            An automated agent that feels completely human.
          </h3>
          <p className="text-slate-400 font-medium text-base sm:text-lg">
            Say goodbye to boring reminder notifications. WishFlow AI takes care of the entire lifecycle of keeping you close with friends, family, and clients.
          </p>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, idx) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5, delay: idx * 0.05 }}
              className="glass-card glass-card-hover rounded-2xl p-6 border border-slate-900 bg-slate-950/40 flex flex-col justify-between min-h-[360px]"
            >
              <div>
                {/* Header Icon */}
                <div className="h-10 w-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shadow-md mb-6 text-violet-400">
                  <div className="absolute inset-0 bg-violet-500/5 opacity-0 hover:opacity-100 transition-opacity" />
                  {feature.icon}
                </div>

                <h4 className="text-lg font-bold text-slate-100 mb-2.5 tracking-tight">{feature.title}</h4>
                <p className="text-sm text-slate-400 leading-relaxed mb-6 font-medium">{feature.description}</p>
              </div>

              {/* Visual mini-illustration */}
              <div className="mt-auto">
                {feature.illustration}
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
};
