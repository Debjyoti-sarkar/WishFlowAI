'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { AppSidebar } from '@/components/dashboard/app-sidebar';
import { DashboardHeader } from '@/components/dashboard/dashboard-header';
import { useUIStore } from '@/stores/ui-store';
import { LoadingScreen } from '@/components/shared/loading-screen';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();
  const { sidebarCollapsed } = useUIStore();

  // Redirect to login if user session is not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading || !isAuthenticated) {
    return <LoadingScreen fullPage={true} message="Authenticating session..." />;
  }

  return (
    <div className="flex h-screen bg-bg-deep text-text-primary overflow-hidden">
      
      {/* 1. Collapsible Sidebar Navigation */}
      <AppSidebar />
      
      {/* 2. Main Content Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Background Grid Pattern */}
        <div className="absolute inset-0 grid-pattern opacity-10 pointer-events-none" />

        {/* Global Dashboard Header */}
        <DashboardHeader />
        
        {/* Page Inner Content */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 relative z-10">
          <div className="mx-auto max-w-7xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
