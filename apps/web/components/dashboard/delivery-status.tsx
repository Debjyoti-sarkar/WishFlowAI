'use client';

import React from 'react';
import { Mail, Send, MessageSquare, BarChart3 } from 'lucide-react';
import { AnalyticsMetrics } from '@/types';

interface DeliveryStatusProps {
  metrics?: AnalyticsMetrics;
  loading?: boolean;
}

export const DeliveryStatus: React.FC<DeliveryStatusProps> = ({ metrics, loading = false }) => {
  if (loading) {
    return (
      <div className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 p-5 space-y-4">
        <h4 className="text-sm font-bold text-slate-350">Delivery Distribution</h4>
        <div className="h-28 bg-slate-900/60 rounded-xl animate-pulse" />
      </div>
    );
  }

  const emailCount = metrics?.channelDistribution?.email || 12;
  const telegramCount = metrics?.channelDistribution?.telegram || 8;
  const whatsappCount = metrics?.channelDistribution?.whatsapp || 18;
  const total = emailCount + telegramCount + whatsappCount || 1;

  const channels = [
    {
      name: 'WhatsApp',
      count: whatsappCount,
      percent: Math.round((whatsappCount / total) * 100),
      icon: <MessageSquare className="h-3.5 w-3.5" />,
      color: 'bg-emerald-500',
      textColor: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
    },
    {
      name: 'Telegram',
      count: telegramCount,
      percent: Math.round((telegramCount / total) * 100),
      icon: <Send className="h-3.5 w-3.5" />,
      color: 'bg-cyan-500',
      textColor: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
    },
    {
      name: 'Email',
      count: emailCount,
      percent: Math.round((emailCount / total) * 100),
      icon: <Mail className="h-3.5 w-3.5" />,
      color: 'bg-red-500',
      textColor: 'text-red-400',
      bgColor: 'bg-red-500/10',
    },
  ];

  return (
    <div className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 p-5 space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-slate-900/40">
        <BarChart3 className="h-4.5 w-4.5 text-slate-500" />
        <h4 className="text-sm font-bold text-slate-200">Channel Distribution</h4>
      </div>

      <div className="space-y-4">
        {channels.map((ch) => (
          <div key={ch.name} className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className={`flex items-center gap-1.5 font-bold ${ch.textColor}`}>
                {ch.icon}
                {ch.name}
              </span>
              <span className="text-slate-400 font-bold">{ch.count} wishes ({ch.percent}%)</span>
            </div>
            
            {/* Progress bar */}
            <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-900">
              <div 
                className={`h-full ${ch.color} rounded-full transition-all duration-500`}
                style={{ width: `${ch.percent}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
