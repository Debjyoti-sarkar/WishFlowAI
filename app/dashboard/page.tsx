'use client';

import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { birthdaysApi } from '@/lib/api/birthdays';
import { messagesApi } from '@/lib/api/messages';
import { deliveryApi } from '@/lib/api/delivery';
import { db } from '@/lib/api/mock-data';
import { useAuthStore } from '@/stores/auth-store';
import { useUIStore } from '@/stores/ui-store';
import { StatsCards } from '@/components/dashboard/stats-cards';
import { UpcomingBirthdays } from '@/components/dashboard/upcoming-birthdays';
import { MessagePreview } from '@/components/dashboard/message-preview';
import { CalendarWidget } from '@/components/dashboard/calendar-widget';
import { DeliveryStatus } from '@/components/dashboard/delivery-status';
import { ActivityFeed } from '@/components/dashboard/activity-feed';
import { RefreshCw, Plus, Calendar, Settings } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { addToast } = useUIStore();
  const queryClient = useQueryClient();

  // Queries
  const { data: birthdays = [], isLoading: birthdaysLoading } = useQuery({
    queryKey: ['birthdays'],
    queryFn: birthdaysApi.getUpcomingBirthdays,
  });

  const { data: messages = [], isLoading: messagesLoading, refetch: refetchMessages } = useQuery({
    queryKey: ['messages'],
    queryFn: messagesApi.getMessages,
  });

  const { data: logs = [], isLoading: logsLoading } = useQuery({
    queryKey: ['delivery-logs'],
    queryFn: deliveryApi.getHistory,
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: async () => db.getAnalytics(),
  });

  // Sync Mutation
  const syncMutation = useMutation({
    mutationFn: async () => {
      // Simulate Google Calendar Sync
      db.syncCalendar();
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['birthdays'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      addToast('Google Calendar synced successfully! Loaded 12 birthdays.', 'success');
    },
    onError: () => {
      addToast('Failed to sync Google Calendar.', 'error');
    }
  });

  const handleSync = () => {
    syncMutation.mutate();
  };

  const isDataLoading = birthdaysLoading || messagesLoading || logsLoading || analyticsLoading;

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Welcome header section */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-extrabold text-slate-100 tracking-tight">
            Welcome back, {user?.name || 'Deb'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-semibold mt-0.5">
            Here's what is happening on your birthday automation platform today.
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleSync}
            disabled={syncMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 text-xs font-bold text-slate-350 hover:text-slate-100 px-3.5 py-2.5 shadow-sm transition-all duration-200 active:scale-98 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncMutation.isPending ? 'animate-spin text-violet-400' : ''}`} />
            Sync Calendar
          </button>
          <Link
            href="/dashboard/birthdays"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 text-xs font-bold text-white px-3.5 py-2.5 shadow-lg shadow-violet-600/10 hover:shadow-violet-600/25 transition-all duration-200 active:scale-98"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Birthday
          </Link>
        </div>
      </div>

      {/* 1. Statistic Cards Row */}
      <StatsCards metrics={analytics} loading={isDataLoading} />

      {/* 2. Primary widgets section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Left widgets (Approval card + Upcoming list) */}
        <div className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Needs Approval Card */}
            <MessagePreview 
              messages={messages} 
              refetch={refetchMessages} 
              loading={isDataLoading} 
            />

            {/* Upcoming birthdays list */}
            <UpcomingBirthdays 
              birthdays={birthdays} 
              loading={isDataLoading} 
            />
          </div>

          {/* Delivery log feed */}
          <ActivityFeed logs={logs} loading={isDataLoading} />
        </div>

        {/* Right widgets (Calendar widget + Channel chart) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Birthdays calendar month view */}
          <CalendarWidget birthdays={birthdays} loading={isDataLoading} />

          {/* Channel distribution graph */}
          <DeliveryStatus metrics={analytics} loading={isDataLoading} />
        </div>

      </div>

    </div>
  );
}
