'use client';

import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { calendarApi } from '@/lib/api/calendar';
import { db } from '@/lib/api/mock-data';
import { PageHeader } from '@/components/shared/page-header';
import { LoadingScreen } from '@/components/shared/loading-screen';
import { useUIStore } from '@/stores/ui-store';
import { 
  Calendar, 
  Link2, 
  Link2Off, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Info,
  CalendarDays,
  UserCheck
} from 'lucide-react';
import { format } from 'date-fns';

export default function CalendarSyncPage() {
  const queryClient = useQueryClient();
  const { addToast } = useUIStore();

  // Queries
  const { data: status, isLoading } = useQuery({
    queryKey: ['calendar-status'],
    queryFn: calendarApi.getStatus,
  });

  // Mutations
  const connectMutation = useMutation({
    mutationFn: calendarApi.connect,
    onSuccess: (redirectUrl) => {
      // Simulate connection redirect
      db.syncCalendar();
      queryClient.invalidateQueries({ queryKey: ['calendar-status'] });
      queryClient.invalidateQueries({ queryKey: ['birthdays'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      addToast('Google Calendar account linked successfully!', 'success');
    },
    onError: () => addToast('Failed to connect Google Calendar.', 'error')
  });

  const syncMutation = useMutation({
    mutationFn: calendarApi.sync,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['calendar-status'] });
      queryClient.invalidateQueries({ queryKey: ['birthdays'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      addToast('Birthdays calendar sync completed!', 'success');
    },
    onError: () => addToast('Sync failed. Please verify connection.', 'error')
  });

  const disconnectMutation = useMutation({
    mutationFn: calendarApi.disconnect,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar-status'] });
      queryClient.invalidateQueries({ queryKey: ['birthdays'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      addToast('Google Calendar disconnected.', 'info');
    },
    onError: () => addToast('Failed to disconnect account.', 'error')
  });

  const handleConnect = () => {
    connectMutation.mutate();
  };

  const handleSync = () => {
    syncMutation.mutate();
  };

  const handleDisconnect = () => {
    disconnectMutation.mutate();
  };

  if (isLoading) {
    return <LoadingScreen message="Checking integration profiles..." />;
  }

  const isConnected = status?.isConnected || false;
  const lastSyncStr = status?.lastSyncedAt 
    ? format(new Date(status.lastSyncedAt), 'MMM d, yyyy h:mm a')
    : 'Never';

  // Fictional synced events list
  const syncedEvents = [
    { name: 'Priya Nair', event: 'Priya\'s Birthday', date: 'June 24', status: 'Linked' },
    { name: 'Arjun Mehta', event: 'Arjun Bday', date: 'June 25', status: 'Linked' },
    { name: 'Sneha Kapoor', event: 'Sister Sneha Birthday', date: 'June 28', status: 'Linked' },
    { name: 'Rahul Sharma', event: 'Rahul Sharma Birthday', date: 'August 14', status: 'Linked' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar Sync"
        description="Sync dates directly from your calendars. We bidirectionally monitor dates for your contacts."
      />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Integration Status Card */}
        <div className="md:col-span-5 space-y-6">
          <div className="glass-card rounded-2xl p-6 border border-slate-900 bg-slate-950/40 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-900/60">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-blue-400" />
                <h4 className="text-sm font-bold text-slate-200">Google Calendar</h4>
              </div>
              <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${
                isConnected 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-450' 
                  : 'bg-slate-900 border-slate-800 text-slate-500'
              }`}>
                {isConnected ? 'ACTIVE SYNC' : 'DISCONNECTED'}
              </span>
            </div>

            {isConnected ? (
              /* CONNECTED STATE */
              <div className="space-y-4">
                <div className="flex items-start gap-3 bg-slate-900/40 p-4 border border-slate-900 rounded-xl text-xs font-semibold text-slate-400">
                  <CheckCircle2 className="h-5 w-5 text-emerald-450 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-slate-200">Linked to Google Account</p>
                    <p className="text-[10px] text-slate-500">{status?.email || 'deb@wishflow.ai'}</p>
                    <p className="text-[10px] text-slate-500">Last Synced: {lastSyncStr}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={handleSync}
                    disabled={syncMutation.isPending}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 py-3 text-xs font-bold text-white shadow shadow-violet-600/10 disabled:opacity-50 cursor-pointer"
                  >
                    {syncMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                    Sync Now
                  </button>
                  <button
                    onClick={handleDisconnect}
                    disabled={disconnectMutation.isPending}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 hover:text-red-400 px-4 py-3 text-xs font-bold text-slate-400 cursor-pointer"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            ) : (
              /* DISCONNECTED STATE */
              <div className="space-y-4">
                <p className="text-xs text-slate-450 leading-relaxed font-semibold">
                  Link your calendar to automatically scan contacts for birthday events. This imports birthdays in one click and keeps countdowns active.
                </p>
                <button
                  onClick={handleConnect}
                  disabled={connectMutation.isPending}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-650 hover:bg-blue-600 py-3 text-xs font-bold text-white shadow shadow-blue-600/10 cursor-pointer"
                >
                  {connectMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Link2 className="h-4 w-4" />
                  )}
                  Connect Google Account
                </button>
              </div>
            )}
          </div>

          {/* Sync details info note */}
          <div className="glass-card rounded-2xl p-5 border border-slate-900 bg-slate-950/40 flex gap-3 text-xs font-semibold text-slate-450">
            <Info className="h-5 w-5 text-violet-400 shrink-0" />
            <p className="leading-relaxed">
              We sync calendar entries once every 24 hours automatically. Manual "Sync Now" updates the queue instantly. Only events labeled "Birthday", "Bday", or containing birthday dates are processed.
            </p>
          </div>
        </div>

        {/* Right Column: Synced Events List */}
        <div className="md:col-span-7">
          <div className="glass-card rounded-2xl p-6 border border-slate-900 bg-slate-950/40 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-900/40">
              <CalendarDays className="h-4.5 w-4.5 text-slate-500" />
              <h4 className="text-sm font-bold text-slate-200">Imported Calendar Events</h4>
            </div>

            {!isConnected ? (
              <p className="text-center text-xs text-slate-500 py-12">Connect a Google Account to inspect imported events.</p>
            ) : (
              <div className="space-y-3">
                {syncedEvents.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-900/35 border border-slate-900 rounded-xl flex justify-between items-center text-xs font-semibold"
                  >
                    <div>
                      <span className="text-slate-250 font-bold block">{item.event}</span>
                      <span className="text-[10px] text-slate-500">Contact: {item.name}</span>
                    </div>
                    
                    <div className="text-right">
                      <span className="text-violet-450 block">{item.date}</span>
                      <span className="text-[9px] text-slate-500 flex items-center gap-0.5 justify-end">
                        <UserCheck className="h-3 w-3 text-emerald-450" /> Synced
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
