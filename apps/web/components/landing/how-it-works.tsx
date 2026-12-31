'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Users, Link2, Sparkles, Send } from 'lucide-react';

export const HowItWorks: React.FC = () => {
  const steps = [
    {
      step: '01',
      icon: <Users className="h-5 w-5 text-violet-400" />,
      title: 'Add your people',
      description: 'Import contacts manually or upload a CSV. Set relationships, tone defaults, and write small personality notes.',
      preview: (
        <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-violet-500/10 flex items-center justify-center text-xs font-bold text-violet-400">
            PN
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold text-slate-200 truncate">Priya Nair</p>
            <p className="text-[9px] text-slate-500 truncate">Friend • Coffee lover</p>
          </div>
          <span className="text-[8px] bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-bold">
            + Tag
          </span>
        </div>
      ),
    },
    {
      step: '02',
      icon: <Link2 className="h-5 w-5 text-pink-400" />,
      title: 'Sync calendar',
      description: 'Connect Google Calendar or Outlook in one click. WishFlow automatically loads and keeps birthdays updated.',
      preview: (
        <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 flex flex-col gap-1.5">
          <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
            <span>Google Account</span>
            <span className="text-emerald-400 flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Connected
            </span>
          </div>
          <p className="text-[9px] text-slate-500">deb@wishflow.ai • 12 events imported</p>
        </div>
      ),
    },
    {
      step: '03',
      icon: <Sparkles className="h-5 w-5 text-blue-400" />,
      title: 'AI crafts messages',
      description: 'Ahead of time, the AI drafts a completely custom birthday message according to their language, tone, and interests.',
      preview: (
        <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 flex flex-col gap-1.5">
          <div className="text-[8px] font-bold uppercase tracking-wider text-blue-400">Drafting...</div>
          <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
            <div className="h-full w-4/5 bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full" />
          </div>
          <p className="text-[9px] font-mono text-slate-400 italic">"Wishing you a sweet birthday..."</p>
        </div>
      ),
    },
    {
      step: '04',
      icon: <Send className="h-5 w-5 text-emerald-400" />,
      title: 'Approve or auto-send',
      description: 'Get a notification to review and edit the draft, or enable Autopilot to send wishes automatically at the perfect time.',
      preview: (
        <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 flex justify-between items-center">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-[9px] font-bold text-slate-400">Autopilot Active</span>
          </div>
          <div className="text-[9px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
            Delivered
          </div>
        </div>
      ),
    },
  ];

  return (
    <section id="how-it-works" className="relative py-28 bg-slate-900/60 border-y border-slate-800 overflow-hidden">
      {/* Grid background */}
      <div className="absolute inset-0 grid-pattern opacity-30 pointer-events-none" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-violet-400">Automation Timeline</h2>
          <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">
            Set it up once. Automate forever.
          </h3>
          <p className="text-slate-400 font-medium text-base sm:text-lg">
            Stay connected with everyone who matters to you, completely hands-free.
          </p>
        </div>

        {/* Steps container */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          
          {/* Connector line for desktop (hidden on mobile) */}
          <div className="hidden lg:block absolute top-[44px] left-[15%] right-[15%] h-[1px] bg-slate-800 z-0" />

          {steps.map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="flex flex-col items-center text-center space-y-4 relative z-10"
            >
              {/* Step circle */}
              <div className="h-14 w-14 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-300 font-extrabold text-base relative shadow-md shadow-black/30 group hover:border-violet-500/40 transition-colors">
                {/* Number Badge */}
                <div className="absolute -top-2 -right-2 text-[9px] font-extrabold bg-violet-600 text-white h-4.5 w-6 rounded-full flex items-center justify-center border border-slate-950">
                  {item.step}
                </div>
                {item.icon}
              </div>

              {/* Title & Desc */}
              <div className="space-y-2">
                <h4 className="text-base font-bold text-slate-100 tracking-tight">{item.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed max-w-[240px] mx-auto font-medium">
                  {item.description}
                </p>
              </div>

              {/* Mini Preview Widget */}
              <div className="w-full max-w-[220px] pt-4">
                {item.preview}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
