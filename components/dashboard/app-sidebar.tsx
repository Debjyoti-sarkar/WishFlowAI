'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useUIStore } from '@/stores/ui-store';
import { useAuthStore } from '@/stores/auth-store';
import { Logo } from '@/components/shared/logo';
import { 
  LayoutDashboard, 
  Calendar, 
  Users, 
  MessageSquare, 
  Send, 
  BarChart2, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  LogOut, 
  Sparkles 
} from 'lucide-react';

export const AppSidebar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  const navItems = [
    { name: 'Overview', href: '/dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
    { name: 'Birthdays', href: '/dashboard/birthdays', icon: <Calendar className="h-5 w-5" /> },
    { name: 'Contacts', href: '/dashboard/contacts', icon: <Users className="h-5 w-5" /> },
    { name: 'Messages', href: '/dashboard/messages', icon: <MessageSquare className="h-5 w-5" /> },
    { name: 'Calendar Sync', href: '/dashboard/calendar', icon: <Calendar className="h-5 w-5" /> }, // wait! Use same Calendar or calendarrange
    { name: 'Delivery History', href: '/dashboard/delivery', icon: <Send className="h-5 w-5" /> },
    { name: 'Analytics', href: '/dashboard/analytics', icon: <BarChart2 className="h-5 w-5" /> },
    { name: 'Settings', href: '/dashboard/settings', icon: <Settings className="h-5 w-5" /> },
  ];

  return (
    <aside
      className={`h-screen bg-slate-950/60 border-r border-slate-900/60 flex flex-col justify-between transition-all duration-300 relative z-30 select-none ${
        sidebarCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Sidebar header (Logo & collapse btn) */}
      <div className="p-4 border-b border-slate-900/40 flex items-center justify-between min-h-[73px]">
        {!sidebarCollapsed ? (
          <Logo className="scale-90 origin-left" />
        ) : (
          <Logo iconOnly={true} className="mx-auto" />
        )}

        {/* Collapse button floating */}
        <button
          onClick={toggleSidebar}
          className="absolute -right-3 top-5 h-6 w-6 rounded-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 flex items-center justify-center shadow-md cursor-pointer hover:border-slate-700"
        >
          {sidebarCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${
                isActive
                  ? 'bg-violet-650 text-white shadow-md shadow-violet-500/10'
                  : 'text-slate-450 hover:text-slate-200 hover:bg-slate-900/50'
              }`}
            >
              <div className="shrink-0">{item.icon}</div>
              {!sidebarCollapsed && <span className="truncate">{item.name}</span>}
              
              {/* Tooltip on hover if collapsed */}
              {sidebarCollapsed && (
                <div className="absolute left-16 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-350 text-[10px] font-bold tracking-wide pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl z-50">
                  {item.name}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom section (Upgrade promo card & user card) */}
      <div className="p-4 border-t border-slate-900/40 space-y-4">
        {/* Upgrade card */}
        {!sidebarCollapsed && user?.plan !== 'team' && (
          <div className="glass-card rounded-2xl p-4 border border-violet-500/20 bg-violet-600/5 shadow-inner relative overflow-hidden">
            <div className="absolute top-0 right-0 w-16 h-16 bg-violet-550/15 rounded-full blur-xl" />
            <div className="flex gap-2.5 items-start mb-2 relative z-10">
              <Sparkles className="h-4 w-4 text-violet-400 shrink-0 mt-0.5" />
              <div>
                <h5 className="text-xs font-bold text-slate-100">Upgrade to Team</h5>
                <p className="text-[10px] text-slate-450 mt-0.5 leading-relaxed font-semibold">
                  Get shared workspaces, admin controls, and team approvals.
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/settings"
              className="w-full inline-flex items-center justify-center rounded-xl bg-violet-650 hover:bg-violet-600 py-1.5 text-[10px] font-bold text-white shadow-md transition-colors"
            >
              Upgrade Plan
            </Link>
          </div>
        )}

        {/* User profile details */}
        <div className={`flex items-center justify-between ${sidebarCollapsed ? 'flex-col gap-3.5' : ''}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-violet-500 to-pink-500 flex items-center justify-center text-white font-extrabold text-sm shadow-md">
              {user?.name?.[0] || 'D'}
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-200 truncate">{user?.name || 'Deb'}</p>
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                  {user?.plan || 'pro'} Plan
                </p>
              </div>
            )}
          </div>

          <button
            onClick={handleLogout}
            className={`text-slate-450 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-900/60 transition-colors cursor-pointer ${
              sidebarCollapsed ? 'mx-auto' : ''
            }`}
            title="Log out"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
