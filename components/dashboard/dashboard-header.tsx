'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useUIStore } from '@/stores/ui-store';
import { db } from '@/lib/api/mock-data';
import { NotificationItem } from '@/types';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { Bell, Calendar, Check, Circle, Trash2, X } from 'lucide-react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';

export const DashboardHeader: React.FC = () => {
  const pathname = usePathname();
  const { toggleNotifications } = useUIStore();
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  // Load notifications from mock db
  const { data: notifications = [], refetch } = useQuery<NotificationItem[]>({
    queryKey: ['notifications'],
    queryFn: async () => db.getNotifications(),
  });

  useEffect(() => {
    setUnreadCount(notifications.filter(n => !n.isRead).length);
  }, [notifications]);

  // Map pathnames to breadcrumbs
  const getPageTitle = () => {
    const segment = pathname.split('/').pop();
    if (!segment || segment === 'dashboard') return 'Overview';
    
    // Capitalize first letter
    return segment.charAt(0).toUpperCase() + segment.slice(1);
  };

  const handleMarkRead = (id: string) => {
    db.markNotificationRead(id);
    refetch();
  };

  const handleMarkAllRead = () => {
    db.markAllNotificationsRead();
    refetch();
  };

  return (
    <header className="relative bg-slate-950/20 border-b border-slate-900/60 px-6 py-4 flex items-center justify-between min-h-[73px]">
      
      {/* Page Breadcrumb Title */}
      <div className="flex items-center gap-2">
        <span className="text-slate-500 font-semibold text-sm">Dashboard</span>
        <span className="text-slate-650 text-xs">/</span>
        <span className="text-slate-200 font-bold text-sm">{getPageTitle()}</span>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-4">
        {/* Date Display */}
        <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-400 bg-slate-900/40 border border-slate-900 px-3 py-1.5 rounded-xl shadow-inner">
          <Calendar className="h-3.5 w-3.5 text-violet-400" />
          <span>{format(new Date('2026-06-23'), 'eeee, MMMM d, yyyy')}</span>
        </div>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="relative flex h-9.5 w-9.5 items-center justify-center rounded-xl bg-slate-900/50 border border-slate-800/80 text-slate-350 hover:text-slate-100 hover:bg-slate-850 hover:border-slate-700/80 focus:outline-none transition-all duration-300"
            aria-label="View notifications"
          >
            <Bell className="h-4.5 w-4.5" />
            
            {/* Unread badge badge */}
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-pink-500 text-[8px] font-extrabold text-white border border-slate-950">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {isOpen && (
            <>
              {/* Overlay backdrop */}
              <div className="fixed inset-0 z-40 cursor-default" onClick={() => setIsOpen(false)} />
              
              <div className="absolute right-0 mt-3 w-80 rounded-2xl border border-slate-800 bg-slate-950 shadow-2xl p-4 space-y-3 z-50 glass-card">
                <div className="flex items-center justify-between border-b border-slate-900 pb-2.5">
                  <span className="text-xs font-bold text-slate-200">Recent Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-[9px] font-bold text-violet-400 hover:text-violet-300 transition-colors uppercase tracking-wider cursor-pointer"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>

                {/* Notifications list */}
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="text-center text-xs text-slate-500 py-6">No notifications found.</p>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => handleMarkRead(notif.id)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer text-left flex gap-2.5 ${
                          notif.isRead
                            ? 'bg-slate-950/30 border-slate-900/60 text-slate-450 hover:bg-slate-900/10'
                            : 'bg-violet-650/5 border-violet-500/15 text-slate-200 hover:bg-violet-600/5'
                        }`}
                      >
                        {/* Bullet */}
                        {!notif.isRead ? (
                          <Circle className="h-2.5 w-2.5 fill-violet-400 text-violet-400 mt-1 shrink-0 animate-pulse" />
                        ) : (
                          <div className="h-2.5 w-2.5 mt-1 shrink-0" />
                        )}
                        
                        <div className="space-y-0.5 flex-1 min-w-0">
                          <h5 className="text-[11px] font-bold tracking-tight truncate">{notif.title}</h5>
                          <p className="text-[10px] text-slate-400 leading-normal font-medium break-words">
                            {notif.description}
                          </p>
                          <span className="text-[8px] text-slate-500 font-semibold block pt-0.5">
                            {format(new Date(notif.timestamp), 'h:mm a')}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
