'use client';

import React from 'react';
import Link from 'next/link';
import { Birthday } from '@/types';
import { format } from 'date-fns';
import { Mail, Send, MessageSquare, ArrowRight, Sparkles } from 'lucide-react';

interface UpcomingBirthdaysProps {
  birthdays: Birthday[];
  loading?: boolean;
}

export const UpcomingBirthdays: React.FC<UpcomingBirthdaysProps> = ({ birthdays, loading = false }) => {
  if (loading) {
    return (
      <div className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 p-5 space-y-4">
        <h4 className="text-sm font-bold text-slate-300">Upcoming Birthdays</h4>
        <div className="space-y-2 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-14 bg-slate-900/60 rounded-xl border border-slate-900" />
          ))}
        </div>
      </div>
    );
  }

  // Filter out inactive or past ones, only show top 4 upcoming
  const upcomingList = birthdays.filter(b => b.status === 'active').slice(0, 4);

  const getChannelIcon = (channel: Birthday['preferredChannel']) => {
    switch (channel) {
      case 'email': return <Mail className="h-3.5 w-3.5" />;
      case 'telegram': return <Send className="h-3.5 w-3.5" />;
      case 'whatsapp': return <MessageSquare className="h-3.5 w-3.5" />;
    }
  };

  const getChannelLabel = (channel: Birthday['preferredChannel']) => {
    switch (channel) {
      case 'email': return 'Email';
      case 'telegram': return 'Telegram';
      case 'whatsapp': return 'WhatsApp';
    }
  };

  return (
    <div className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 p-5 space-y-4 flex flex-col justify-between h-full">
      <div className="space-y-4">
        <div className="flex justify-between items-center pb-2 border-b border-slate-900/40">
          <h4 className="text-sm font-bold text-slate-200">Upcoming Birthdays</h4>
          <Link
            href="/dashboard/birthdays"
            className="text-[10px] font-bold text-violet-400 hover:text-violet-300 flex items-center gap-0.5 transition-colors"
          >
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {upcomingList.length === 0 ? (
          <p className="text-center text-xs text-slate-500 py-6">No upcoming birthdays.</p>
        ) : (
          <div className="space-y-3">
            {upcomingList.map((item) => {
              const dateObj = new Date(item.birthDate);
              const formattedDate = format(dateObj, 'MMM d');
              const isVeryClose = item.daysRemaining <= 2;

              return (
                <div
                  key={item.id}
                  className="bg-slate-900/40 border border-slate-900 rounded-xl p-3 flex justify-between items-center hover:border-slate-850 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-slate-900 border border-slate-850 flex items-center justify-center font-bold text-xs text-slate-350 shadow-inner">
                      {item.contactName[0]}
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-200">{item.contactName}</h5>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[9px] font-semibold text-slate-500">{formattedDate} ({item.age} yrs)</span>
                        <span className="text-slate-650 text-[9px]">•</span>
                        <span className="flex items-center gap-0.5 text-[9px] text-slate-450 font-bold">
                          {getChannelIcon(item.preferredChannel)}
                          {getChannelLabel(item.preferredChannel)}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className={`text-xs font-bold block ${isVeryClose ? 'text-pink-400' : 'text-violet-400'}`}>
                        {item.daysRemaining === 0 ? 'Today 🎉' : item.daysRemaining === 1 ? 'Tomorrow' : `In ${item.daysRemaining} days`}
                      </span>
                      {item.isAutomated && (
                        <span className="text-[8px] font-extrabold text-emerald-450 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                          Auto
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/dashboard/messages/${item.id}`} // Link to customization editor!
                      className="h-7 w-7 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-250 hover:border-slate-700 transition-colors shadow-inner"
                      title="Customize message"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
