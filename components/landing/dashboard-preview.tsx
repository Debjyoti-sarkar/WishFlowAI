'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, Calendar, MessageSquare, Send, Check, AlertCircle, RefreshCw, BarChart2, Plus } from 'lucide-react';

export const DashboardPreview: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'upcoming' | 'messages' | 'delivery'>('overview');

  // Auto-switch tabs for preview
  useEffect(() => {
    const tabs: ('overview' | 'upcoming' | 'messages' | 'delivery')[] = ['overview', 'upcoming', 'messages', 'delivery'];
    const interval = setInterval(() => {
      setActiveTab((prev) => {
        const nextIndex = (tabs.indexOf(prev) + 1) % tabs.length;
        return tabs[nextIndex];
      });
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const tabsInfo = [
    { id: 'overview', name: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'upcoming', name: 'Upcoming', icon: <Calendar className="h-4 w-4" /> },
    { id: 'messages', name: 'AI Writer', icon: <MessageSquare className="h-4 w-4" /> },
    { id: 'delivery', name: 'Delivery Logs', icon: <Send className="h-4 w-4" /> },
  ] as const;

  return (
    <section id="product" className="relative py-28 bg-slate-900/60 border-y border-slate-800 overflow-hidden">
      {/* Background glow behind dashboard */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-violet-600/10 rounded-full blur-3xl opacity-60 pointer-events-none" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-violet-400">Product Tour</h2>
          <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">
            A command center for birthdays.
          </h3>
          <p className="text-slate-400 font-medium text-base sm:text-lg">
            Explore the dashboard interface. Easily manage contacts, configure delivery channels, and orchestrate the AI Agent.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex justify-center mb-8">
          <div className="flex bg-slate-950 border border-slate-850 p-1.5 rounded-2xl gap-1">
            {tabsInfo.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
                    active
                      ? 'bg-violet-600 text-white shadow-md shadow-violet-500/10'
                      : 'text-slate-450 hover:text-slate-200 hover:bg-slate-900/50'
                  }`}
                >
                  {tab.icon}
                  {tab.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Browser Mockup */}
        <div className="glass-card rounded-2xl border border-slate-800 bg-slate-950/80 shadow-2xl overflow-hidden max-w-5xl mx-auto">
          {/* Browser Window Header */}
          <div className="flex items-center justify-between bg-slate-950 px-4 py-3 border-b border-slate-900">
            {/* Window dots */}
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-red-500/80" />
              <span className="h-3 w-3 rounded-full bg-yellow-500/80" />
              <span className="h-3 w-3 rounded-full bg-green-500/80" />
            </div>
            {/* Search address bar */}
            <div className="bg-slate-900 border border-slate-850 rounded-lg text-[10px] text-slate-500 px-10 py-1 max-w-md w-full text-center truncate font-mono select-none">
              wishflow.ai/dashboard
            </div>
            <div className="w-12" /> {/* Spacer */}
          </div>

          {/* Browser Window Body */}
          <div className="grid grid-cols-1 md:grid-cols-12 min-h-[500px]">
            
            {/* Sidebar Mockup */}
            <div className="md:col-span-3 bg-slate-950/40 border-r border-slate-900/60 p-4 flex flex-col justify-between">
              <div className="space-y-6">
                {/* Logo placeholder */}
                <div className="flex items-center gap-2 font-bold text-sm text-slate-250 select-none">
                  <span className="h-6 w-6 rounded-lg bg-violet-650 flex items-center justify-center text-white text-[10px]">W</span>
                  <span>WishFlow AI</span>
                </div>
                
                {/* Links */}
                <div className="space-y-1.5">
                  <span className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold bg-slate-900 text-slate-200">
                    <LayoutDashboard className="h-3.5 w-3.5 text-violet-400" />
                    Overview
                  </span>
                  <span className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-slate-500 hover:text-slate-350">
                    <Calendar className="h-3.5 w-3.5" />
                    Birthdays
                  </span>
                  <span className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-slate-500 hover:text-slate-350">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Messages
                  </span>
                  <span className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-slate-500 hover:text-slate-350">
                    <Send className="h-3.5 w-3.5" />
                    Delivery History
                  </span>
                </div>
              </div>

              {/* Bottom sidebar user profile card */}
              <div className="border-t border-slate-900 pt-4 flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-full bg-violet-500/10 flex items-center justify-center font-bold text-xs text-violet-400">
                  D
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-300 truncate">Deb</p>
                  <p className="text-[9px] text-slate-500 truncate">Pro Account</p>
                </div>
              </div>
            </div>

            {/* Dashboard Content Mockup */}
            <div className="md:col-span-9 p-6 bg-slate-950/20">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.25 }}
                  className="h-full"
                >
                  
                  {/* TAB 1: OVERVIEW */}
                  {activeTab === 'overview' && (
                    <div className="space-y-6">
                      <div className="flex justify-between items-center">
                        <h4 className="text-sm font-bold text-slate-200">Good morning, Deb</h4>
                        <span className="text-[10px] text-slate-500 font-semibold">June 23, 2026</span>
                      </div>
                      
                      {/* Stats row */}
                      <div className="grid grid-cols-3 gap-4">
                        <div className="bg-slate-900/50 border border-slate-900 rounded-xl p-3.5">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Upcoming Birthdays</p>
                          <p className="text-xl font-extrabold text-slate-200 mt-1">3 this week</p>
                        </div>
                        <div className="bg-slate-900/50 border border-slate-900 rounded-xl p-3.5">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Automated Success</p>
                          <p className="text-xl font-extrabold text-slate-200 mt-1">98.7%</p>
                        </div>
                        <div className="bg-slate-900/50 border border-slate-900 rounded-xl p-3.5">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Time Saved</p>
                          <p className="text-xl font-extrabold text-slate-200 mt-1">42 Hours</p>
                        </div>
                      </div>

                      {/* Main row layout */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Approval Widget */}
                        <div className="bg-slate-900/80 border border-slate-850 p-4 rounded-xl space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-slate-200">Needs Approval</span>
                            <span className="text-[8px] bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded font-bold uppercase">Pending</span>
                          </div>
                          <p className="text-[11px] font-bold text-slate-350">Priya Nair (June 24)</p>
                          <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-900 text-[10px] text-slate-400 font-medium">
                            "Happy early birthday Priya! 🎉 Let's celebrate soon at that new design studio! ☕"
                          </div>
                          <div className="flex justify-end gap-2">
                            <button className="text-[9px] font-bold text-slate-450 hover:text-slate-200 px-2.5 py-1">Edit</button>
                            <button className="text-[9px] font-bold bg-violet-650 hover:bg-violet-600 text-white px-3 py-1 rounded">Approve</button>
                          </div>
                        </div>

                        {/* Recent logs widget */}
                        <div className="bg-slate-900/40 border border-slate-900 p-4 rounded-xl space-y-3">
                          <span className="text-xs font-bold text-slate-200">Activity Log</span>
                          <div className="space-y-2 text-[10px] font-mono leading-relaxed">
                            <div className="flex gap-2 text-slate-500">
                              <span>08:45</span>
                              <span className="text-slate-350">Rahul Sharma detected</span>
                            </div>
                            <div className="flex gap-2 text-slate-500">
                              <span>08:45</span>
                              <span className="text-slate-350">AI crafted message options</span>
                            </div>
                            <div className="flex gap-2 text-slate-500">
                              <span>09:00</span>
                              <span className="text-emerald-400 font-semibold">Delivered via Telegram</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: UPCOMING */}
                  {activeTab === 'upcoming' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-900">
                        <span className="text-xs font-bold text-slate-400">Upcoming Birthdays</span>
                        <button className="text-[10px] font-bold bg-violet-650 text-white px-3 py-1.5 rounded-lg flex items-center gap-1">
                          <Plus className="h-3.5 w-3.5" /> Add Birthday
                        </button>
                      </div>

                      {/* Birthday grid */}
                      <div className="space-y-2">
                        {[
                          { name: 'Priya Nair', relationship: 'Friend', days: 'Tomorrow', age: '28th Birthday' },
                          { name: 'Arjun Mehta', relationship: 'Colleague', days: 'In 2 days', age: '37th Birthday' },
                          { name: 'Sneha Kapoor', relationship: 'Family', days: 'In 5 days', age: '31st Birthday' },
                          { name: 'Ananya Iyer', relationship: 'Friend', days: 'In 19 days', age: '29th Birthday' },
                        ].map((b) => (
                          <div key={b.name} className="bg-slate-900/60 border border-slate-900 rounded-xl p-3.5 flex justify-between items-center">
                            <div className="flex items-center gap-3">
                              <div className="h-7 w-7 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xs text-slate-300">
                                {b.name[0]}
                              </div>
                              <div>
                                <h5 className="text-xs font-bold text-slate-200">{b.name}</h5>
                                <p className="text-[9px] text-slate-500 font-semibold">{b.relationship} • {b.age}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-xs font-bold text-violet-400 block">{b.days}</span>
                              <span className="text-[8px] text-slate-500 font-semibold">Active Bot</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: AI MESSAGES */}
                  {activeTab === 'messages' && (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                      {/* Form Panel */}
                      <div className="sm:col-span-5 bg-slate-900/60 border border-slate-900 rounded-xl p-4 space-y-3.5">
                        <span className="text-xs font-bold text-slate-200">AI Input Preferences</span>
                        
                        <div className="space-y-2.5">
                          <div>
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wide">Tone</label>
                            <div className="bg-slate-950 border border-slate-900 rounded-lg p-2 text-xs font-bold text-slate-300 flex justify-between items-center cursor-pointer">
                              <span>Warm & Thoughtful</span>
                              <span>▼</span>
                            </div>
                          </div>
                          <div>
                            <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wide">Interests / Hobbies</label>
                            <div className="bg-slate-950 border border-slate-900 rounded-lg p-2 text-xs text-slate-400 font-medium">
                              Sourdough baking, Hiking, Vancouver
                            </div>
                          </div>
                        </div>

                        <button className="w-full text-[10px] font-bold bg-violet-650 hover:bg-violet-600 text-white py-2 rounded-lg flex items-center justify-center gap-1">
                          <RefreshCw className="h-3.5 w-3.5" /> Regenerate Draft
                        </button>
                      </div>

                      {/* Content preview editor */}
                      <div className="sm:col-span-7 bg-slate-900/80 border border-slate-850 rounded-xl p-4 space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-slate-200">AI Editor Preview</span>
                          <span className="text-[9px] text-slate-500">Character count: 172</span>
                        </div>
                        
                        <textarea
                          readOnly
                          className="w-full h-24 bg-slate-950 border border-slate-900 rounded-xl p-3 text-[10px] text-slate-300 font-medium leading-relaxed resize-none focus:outline-none"
                          value="Happy birthday Sneha! 🎂 Sending you the warmest hugs all the way to Vancouver. I hope your day is filled with gorgeous sourdough bakes and a beautiful hike in the mountains!"
                        />

                        <div className="flex gap-2">
                          <button className="text-[9px] font-bold bg-slate-950 border border-slate-900 px-3 py-1.5 rounded-lg text-slate-400">Make shorter</button>
                          <button className="text-[9px] font-bold bg-slate-950 border border-slate-900 px-3 py-1.5 rounded-lg text-slate-400">Translate to Spanish</button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: DELIVERY LOGS */}
                  {activeTab === 'delivery' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-900">
                        <span className="text-xs font-bold text-slate-400">Recent Delivery Log</span>
                        <div className="flex gap-2">
                          <span className="text-[9px] font-bold text-slate-500">All channels</span>
                          <span className="text-[9px] font-bold text-slate-500">▼</span>
                        </div>
                      </div>

                      {/* Logs Table Mock */}
                      <div className="space-y-1.5 font-mono text-[10px]">
                        {[
                          { time: '2026-06-23 09:00', name: 'Rahul Sharma', channel: 'Telegram', status: 'Delivered', color: 'text-emerald-400' },
                          { time: '2026-06-22 09:02', name: 'Marcus Aurelius', channel: 'Email', status: 'Sent', color: 'text-emerald-400' },
                          { time: '2026-06-18 09:05', name: 'Rohan Das', channel: 'WhatsApp', status: 'Failed', color: 'text-red-400' },
                        ].map((log, i) => (
                          <div key={i} className="bg-slate-900/40 border border-slate-900 rounded-xl p-3 flex justify-between items-center">
                            <div className="flex items-center gap-3">
                              <span className="text-slate-500">{log.time}</span>
                              <span className="text-slate-200 font-sans font-bold">{log.name}</span>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="text-slate-400 font-sans">{log.channel}</span>
                              <span className={`font-sans font-bold ${log.color}`}>{log.status}</span>
                              {log.status === 'Failed' && (
                                <button className="text-[9px] font-sans font-bold bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded">Retry</button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </motion.div>
              </AnimatePresence>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
};
