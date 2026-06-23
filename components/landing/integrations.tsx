'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Mail, Send, MessageSquare, Zap, Plus, Check } from 'lucide-react';

export const Integrations: React.FC = () => {
  const integrations = [
    {
      name: 'Google Calendar',
      icon: <Calendar className="h-6 w-6 text-blue-400" />,
      desc: 'Import contacts and auto-sync birthday dates bidirectionally.',
      status: 'connected',
      actionText: 'Connected',
      bgColor: 'hover:border-blue-500/35',
    },
    {
      name: 'WhatsApp Business',
      icon: <MessageSquare className="h-6 w-6 text-green-400" />,
      desc: 'Send personalized chat notifications directly from a dedicated bot.',
      status: 'connected',
      actionText: 'Connected',
      bgColor: 'hover:border-green-500/35',
    },
    {
      name: 'Telegram Bot',
      icon: <Send className="h-6 w-6 text-cyan-400" />,
      desc: 'Broadcast birthday greetings directly to telegram channels or chats.',
      status: 'connected',
      actionText: 'Connected',
      bgColor: 'hover:border-cyan-500/35',
    },
    {
      name: 'Gmail Service',
      icon: <Mail className="h-6 w-6 text-red-400" />,
      desc: 'Dispatch formal or warm email messages directly through your inbox.',
      status: 'configure',
      actionText: 'Configure',
      bgColor: 'hover:border-red-500/35',
    },
    {
      name: 'Slack Workspaces',
      icon: <Zap className="h-6 w-6 text-pink-400" />,
      desc: 'Ping birthday alerts or deliver automated cards inside team channels.',
      status: 'configure',
      actionText: 'Configure',
      bgColor: 'hover:border-pink-500/35',
    },
    {
      name: 'Microsoft Outlook',
      icon: <Mail className="h-6 w-6 text-indigo-400" />,
      desc: 'Sync birthdays from Office 365 and deliver email wishes.',
      status: 'install',
      actionText: 'Connect',
      bgColor: 'hover:border-indigo-500/35',
    },
  ];

  return (
    <section id="integrations" className="relative py-28 bg-bg-deep">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-violet-400">Integrations</h2>
          <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight leading-tight">
            Works with the tools you already use.
          </h3>
          <p className="text-slate-400 font-medium text-base sm:text-lg">
            Connect your primary calendars and communications channels. No complicated APIs or scripting required.
          </p>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {integrations.map((item, idx) => (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.45, delay: idx * 0.05 }}
              className={`glass-card rounded-2xl p-6 border border-slate-900 bg-slate-950/40 flex flex-col justify-between min-h-[220px] transition-all duration-300 ${item.bgColor}`}
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  {/* Icon */}
                  <div className="h-11 w-11 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shadow-md">
                    {item.icon}
                  </div>
                  
                  {/* Status chip */}
                  {item.status === 'connected' ? (
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                      <Check className="h-3 w-3" /> Connected
                    </span>
                  ) : item.status === 'configure' ? (
                    <span className="text-[10px] font-bold text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2.5 py-1 rounded-full flex items-center gap-1">
                      Configure
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Plus className="h-3 w-3" /> Connect
                    </span>
                  )}
                </div>

                <h4 className="text-base font-bold text-slate-100 mb-2 tracking-tight">{item.name}</h4>
                <p className="text-xs sm:text-sm text-slate-450 leading-relaxed font-medium">{item.desc}</p>
              </div>

              {/* Action trigger links */}
              <div className="mt-6 flex justify-end">
                <button
                  className={`text-xs font-bold px-3.5 py-2 rounded-xl transition-all duration-200 ${
                    item.status === 'connected'
                      ? 'text-slate-400 hover:text-slate-200'
                      : 'bg-slate-900 hover:bg-slate-850 text-slate-350 hover:text-slate-150 border border-slate-850'
                  }`}
                >
                  {item.actionText}
                </button>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
};
