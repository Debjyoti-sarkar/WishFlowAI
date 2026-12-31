'use client';

import React from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { Birthday } from '@/types';

interface CalendarWidgetProps {
  birthdays: Birthday[];
  loading?: boolean;
}

export const CalendarWidget: React.FC<CalendarWidgetProps> = ({ birthdays, loading = false }) => {
  const currentMonthDate = new Date('2026-06-23');

  // Hardcode grid for June 2026 for pixel-perfect presentation
  // June 2026: 1st is Monday, 30 days.
  const daysInJune = Array.from({ length: 30 }, (_, i) => i + 1);
  const startDayOffset = 1; // Monday start (0: Sun, 1: Mon, etc.)
  const calendarGrid = [...Array(startDayOffset).fill(null), ...daysInJune];

  const getBirthdaysOnDay = (day: number | null) => {
    if (!day) return [];
    // Match date string YYYY-MM-DD
    const dateStr = `2026-06-${day.toString().padStart(2, '0')}`;
    return birthdays.filter(b => b.birthDate === dateStr);
  };

  if (loading) {
    return (
      <div className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 p-5 space-y-4">
        <h4 className="text-sm font-bold text-slate-300">Birthdays Calendar</h4>
        <div className="h-40 bg-slate-900/60 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 p-5 space-y-4 flex flex-col justify-between h-full">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex justify-between items-center pb-2 border-b border-slate-900/40">
          <div className="flex items-center gap-1.5">
            <CalendarIcon className="h-4.5 w-4.5 text-violet-400" />
            <h4 className="text-sm font-bold text-slate-200">Birthdays Calendar</h4>
          </div>
          <span className="text-[10px] font-bold text-slate-400">June 2026</span>
        </div>

        {/* Calendar Grid */}
        <div>
          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-[9px] font-extrabold text-slate-500 uppercase tracking-wider mb-2">
            <span>Su</span>
            <span>Mo</span>
            <span>Tu</span>
            <span>We</span>
            <span>Th</span>
            <span>Fr</span>
            <span>Sa</span>
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {calendarGrid.map((day, idx) => {
              const dayBirthdays = getBirthdaysOnDay(day);
              const hasBirthday = dayBirthdays.length > 0;
              const isToday = day === 23; // June 23, 2026
              
              return (
                <div
                  key={idx}
                  className={`aspect-square flex flex-col items-center justify-center rounded-lg text-xs font-semibold relative transition-colors ${
                    !day
                      ? 'text-transparent'
                      : isToday
                      ? 'bg-violet-650 text-white shadow-md shadow-violet-500/20 font-extrabold'
                      : hasBirthday
                      ? 'bg-pink-500/10 border border-pink-500/20 text-pink-400 hover:bg-pink-500/15 cursor-pointer font-bold'
                      : 'text-slate-450 hover:bg-slate-900/40'
                  }`}
                  title={hasBirthday ? dayBirthdays.map(b => b.contactName).join(', ') : undefined}
                >
                  <span>{day}</span>
                  
                  {/* Underdot for birthday */}
                  {hasBirthday && !isToday && (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-pink-400" />
                  )}
                  {hasBirthday && isToday && (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-white" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
