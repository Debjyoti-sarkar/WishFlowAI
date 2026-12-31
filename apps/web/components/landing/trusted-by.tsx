'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, CheckCircle2, Star, Clock, MessageSquare, Mail, Send, Zap } from 'lucide-react';

export const TrustedBy: React.FC = () => {
  const metrics = [
    {
      id: 1,
      value: '12,000+',
      label: 'Birthdays remembered',
      icon: <Calendar className="h-5 w-5 text-violet-400" />,
      color: 'from-violet-500/10 to-indigo-500/10',
      border: 'border-violet-500/15',
    },
    {
      id: 2,
      value: '98.7%',
      label: 'Successful delivery rate',
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-400" />,
      color: 'from-emerald-500/10 to-teal-500/10',
      border: 'border-emerald-500/15',
    },
    {
      id: 3,
      value: '4.9/5',
      label: 'User satisfaction score',
      icon: <Star className="h-5 w-5 text-amber-400" />,
      color: 'from-amber-500/10 to-orange-500/10',
      border: 'border-amber-500/15',
    },
    {
      id: 4,
      value: '3 hrs',
      label: 'Average saved per month',
      icon: <Clock className="h-5 w-5 text-pink-400" />,
      color: 'from-pink-500/10 to-rose-500/10',
      border: 'border-pink-500/15',
    },
  ];

  const integrationLogos = [
    { name: 'Google Calendar', icon: <Calendar className="h-6 w-6 text-blue-400" />, color: 'bg-blue-500/10 border-blue-500/20' },
    { name: 'Gmail', icon: <Mail className="h-6 w-6 text-red-400" />, color: 'bg-red-500/10 border-red-500/20' },
    { name: 'Telegram', icon: <Send className="h-6 w-6 text-cyan-400" />, color: 'bg-cyan-500/10 border-cyan-500/20' },
    { name: 'WhatsApp', icon: <MessageSquare className="h-6 w-6 text-green-400" />, color: 'bg-green-500/10 border-green-500/20' },
    { name: 'Slack', icon: <Zap className="h-6 w-6 text-purple-400" />, color: 'bg-purple-500/10 border-purple-500/20' },
    { name: 'Outlook', icon: <Mail className="h-6 w-6 text-indigo-400" />, color: 'bg-indigo-500/10 border-indigo-500/20' },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  return (
    <section className="relative py-20 bg-slate-900/60 border-y border-slate-800 overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 dot-pattern opacity-30 pointer-events-none" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-bold uppercase tracking-widest text-violet-400 mb-2">Social Proof</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
            Built for people who care about staying connected.
          </h2>
        </div>

        {/* Metrics Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-100px' }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-16"
        >
          {metrics.map((metric) => (
            <motion.div
              key={metric.id}
              variants={itemVariants}
              className={`glass-card rounded-2xl p-5 border ${metric.border} bg-gradient-to-br ${metric.color} flex flex-col justify-between min-h-[140px] relative overflow-hidden`}
            >
              {/* Subtle light reflect */}
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-white/5" />
              
              <div className="flex justify-between items-center mb-4">
                <span className="text-3xl sm:text-4xl font-extrabold text-slate-50 tracking-tight">{metric.value}</span>
                <div className="h-8 w-8 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center justify-center shadow-inner">
                  {metric.icon}
                </div>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-slate-400 tracking-wide">{metric.label}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Brand Integration Row */}
        <div className="border-t border-slate-900 pt-12 text-center">
          <p className="text-xs font-semibold text-slate-500 tracking-wider uppercase mb-6">
            Supports seamless multi-channel distribution
          </p>
          <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-8 md:gap-12">
            {integrationLogos.map((logo) => (
              <div
                key={logo.name}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-950/40 border border-slate-900/60 text-slate-400 hover:text-slate-200 transition-all duration-300 hover:border-slate-800 shadow-sm`}
                title={logo.name}
              >
                <div className={`p-1.5 rounded-lg border ${logo.color}`}>
                  {logo.icon}
                </div>
                <span className="text-xs sm:text-sm font-bold tracking-tight text-slate-400">{logo.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
