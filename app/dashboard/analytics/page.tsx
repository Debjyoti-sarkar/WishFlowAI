'use client';

import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { db } from '@/lib/api/mock-data';
import { PageHeader } from '@/components/shared/page-header';
import { LoadingScreen } from '@/components/shared/loading-screen';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  AreaChart, 
  Area 
} from 'recharts';
import { Clock, CheckCircle2, Send, Award, Sparkles, TrendingUp } from 'lucide-react';

export default function AnalyticsPage() {
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch by waiting for mount
  useEffect(() => {
    setMounted(true);
  }, []);

  // Queries
  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: async () => db.getAnalytics(),
  });

  if (isLoading || !mounted) {
    return <LoadingScreen message="Aggregating performance charts..." />;
  }

  const successRate = analytics?.deliverySuccessRate || 98.7;
  const totalSent = analytics?.totalMessagesSent || 28;
  const timeSaved = analytics?.totalSavedHours || 42;

  // Custom tooltips for nice dark-glass styling
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-xl text-xs font-semibold shadow-2xl glass-card">
          <p className="text-slate-400 mb-1">{label}</p>
          <p className="text-violet-400">{payload[0].name}: {payload[0].value}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader
        title="Analytics & Insights"
        description="Monitor messaging volumes, check transmission statistics, and measure time saved."
      />

      {/* KPI stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="glass-card rounded-2xl p-5 border border-slate-900 bg-slate-950/40 flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Total Time Saved</span>
            <span className="text-xl font-extrabold text-slate-100 mt-0.5">{timeSaved} Hours</span>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 border border-slate-900 bg-slate-950/40 flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Delivery success rate</span>
            <span className="text-xl font-extrabold text-slate-100 mt-0.5">{successRate}%</span>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 border border-slate-900 bg-slate-950/40 flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-400">
            <Send className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Greetings Dispatched</span>
            <span className="text-xl font-extrabold text-slate-100 mt-0.5">{totalSent} Messages</span>
          </div>
        </div>
      </div>

      {/* Grid of charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* Chart 1: Time saved progression */}
        <div className="glass-card rounded-2xl p-5 border border-slate-900 bg-slate-950/40 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-900/40">
            <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Time Saved Cumulative (Hours)</h4>
            <TrendingUp className="h-4 w-4 text-violet-400" />
          </div>
          <div className="h-64 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics?.timeSavedHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#111827" />
                <XAxis dataKey="date" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip content={<CustomTooltip />} />
                <Line 
                  type="monotone" 
                  dataKey="hours" 
                  name="Hours Saved" 
                  stroke="#8b5cf6" 
                  strokeWidth={3} 
                  dot={{ fill: '#8b5cf6', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Success Rate history */}
        <div className="glass-card rounded-2xl p-5 border border-slate-900 bg-slate-950/40 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-900/40">
            <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Delivery Success Rate History (%)</h4>
            <Award className="h-4 w-4 text-emerald-450" />
          </div>
          <div className="h-64 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.successHistory}>
                <defs>
                  <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#111827" />
                <XAxis dataKey="date" stroke="#6b7280" />
                <YAxis domain={[90, 100]} stroke="#6b7280" />
                <Tooltip content={<CustomTooltip />} />
                <Area 
                  type="monotone" 
                  dataKey="rate" 
                  name="Delivery Success %" 
                  stroke="#10b981" 
                  strokeWidth={2.5} 
                  fillOpacity={1} 
                  fill="url(#colorRate)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Birthdays volume by month */}
        <div className="glass-card rounded-2xl p-5 border border-slate-900 bg-slate-950/40 space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between pb-2 border-b border-slate-900/40">
            <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Birthdays Density distribution by month</h4>
            <Sparkles className="h-4 w-4 text-pink-400" />
          </div>
          <div className="h-64 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.monthlyBirthdays}>
                <CartesianGrid strokeDasharray="3 3" stroke="#111827" />
                <XAxis dataKey="month" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip content={<CustomTooltip />} />
                <Bar 
                  dataKey="count" 
                  name="Birthday Events" 
                  fill="#ec4899" 
                  radius={[4, 4, 0, 0]} 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}
