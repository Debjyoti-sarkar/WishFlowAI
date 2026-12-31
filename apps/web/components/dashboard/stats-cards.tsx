'use client';

import React from 'react';
import { Calendar, Send, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { AnalyticsMetrics } from '@/types';

interface StatsCardsProps {
  metrics?: AnalyticsMetrics;
  loading?: boolean;
}

export const StatsCards: React.FC<StatsCardsProps> = ({ metrics, loading = false }) => {
  const cards = [
    {
      title: 'Upcoming Birthdays',
      value: loading ? '...' : '3 this week',
      desc: 'Next: Priya Nair (Tomorrow)',
      icon: <Calendar className="h-5 w-5 text-violet-400" />,
      glowColor: 'bg-violet-500/5',
      borderColor: 'border-violet-500/10',
    },
    {
      title: 'Scheduled Wishes',
      value: loading ? '...' : `${metrics?.scheduledMessagesCount || 0} active`,
      desc: 'Automated queue active',
      icon: <Send className="h-5 w-5 text-pink-400" />,
      glowColor: 'bg-pink-500/5',
      borderColor: 'border-pink-500/10',
    },
    {
      title: 'Delivery success rate',
      value: loading ? '...' : `${metrics?.deliverySuccessRate || 98.7}%`,
      desc: 'Based on last 30 days',
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-400" />,
      glowColor: 'bg-emerald-500/5',
      borderColor: 'border-emerald-500/10',
    },
    {
      title: 'AI Time Saved',
      value: loading ? '...' : `${metrics?.totalSavedHours || 0} hrs`,
      desc: 'Estimated hours saved',
      icon: <Clock className="h-5 w-5 text-amber-400" />,
      glowColor: 'bg-amber-500/5',
      borderColor: 'border-amber-500/10',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
      {cards.map((card) => (
        <div
          key={card.title}
          className={`glass-card rounded-2xl p-5 border ${card.borderColor} bg-slate-950/40 relative overflow-hidden flex flex-col justify-between min-h-[120px]`}
        >
          {/* Subtle glow effect */}
          <div className={`absolute -right-4 -bottom-4 w-20 h-20 ${card.glowColor} rounded-full blur-xl pointer-events-none`} />

          <div className="flex justify-between items-start mb-3">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{card.title}</span>
            <div className="h-8 w-8 rounded-lg bg-slate-900 border border-slate-850 flex items-center justify-center shadow-inner">
              {card.icon}
            </div>
          </div>

          <div>
            <span className="text-xl md:text-2xl font-extrabold text-slate-100 tracking-tight leading-none">
              {card.value}
            </span>
            <p className="text-[10px] text-slate-500 mt-1 font-semibold">{card.desc}</p>
          </div>
        </div>
      ))}
    </div>
  );
};
