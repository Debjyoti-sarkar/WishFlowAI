'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowDown, Check, Zap, Play, Terminal, Circle } from 'lucide-react';

export const AIWorkflow: React.FC = () => {
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    { label: 'Birthday detected', desc: 'Monitors synced calendar events' },
    { label: 'Loads relationship context', desc: 'Reads note tags & history' },
    { label: 'Chooses tone & language', desc: 'Selects friendly, professional, etc.' },
    { label: 'Creates message options', desc: 'Generates 3 tailored options' },
    { label: 'Validates quality', desc: 'Scans for typos or robotic phrases' },
    { label: 'Sends or requests approval', desc: 'Dispatches or queues in dashboard' },
    { label: 'Tracks delivery', desc: 'Confirms send & handles retries' },
  ];

  // Rotate active step to show animation
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % steps.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  const logs = [
    { time: '08:45', msg: 'Birthday detected: Rahul Sharma', active: activeStep >= 0 },
    { time: '08:45', msg: 'Loaded preferences: Family, English + Hindi', active: activeStep >= 1 },
    { time: '08:46', msg: 'Generated 3 message variations (Warm Tone)', active: activeStep >= 3 },
    { time: '08:46', msg: 'Quality check passed: No robotic tokens', active: activeStep >= 4 },
    { time: '09:00', msg: 'Message scheduled via Telegram (Autopilot)', active: activeStep >= 5 },
    { time: '09:00', msg: 'Delivery confirmed: Telegram status 200 OK', active: activeStep >= 6 },
  ];

  return (
    <section className="relative py-28 bg-bg-deep">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-pink-500/30 bg-pink-500/5 px-3 py-1 text-xs font-semibold text-pink-400">
            <Zap className="h-3.5 w-3.5 animate-pulse" />
            <span>Agentic Autopilot</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">
            More than reminders. An AI agent that follows through.
          </h2>
          <p className="text-slate-400 font-medium text-base sm:text-lg">
            Traditional tools just ping you. WishFlow actually gets to work, writing customized options and delivering them directly on schedule.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: Visual Agent Workflow Diagram */}
          <div className="lg:col-span-7 space-y-3.5 relative">
            <div className="absolute top-4 left-6 bottom-4 w-[2px] bg-slate-900 z-0" />
            
            {steps.map((step, idx) => {
              const isActive = activeStep === idx;
              const isPast = activeStep > idx;

              return (
                <div key={step.label} className="flex items-start gap-4 relative z-10">
                  {/* Indicator Dot */}
                  <div className="relative flex items-center justify-center h-12 w-12 shrink-0">
                    <motion.div
                      animate={isActive ? { scale: [1, 1.25, 1] } : { scale: 1 }}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                      className={`h-5 w-5 rounded-full border-2 flex items-center justify-center transition-colors duration-300 ${
                        isActive
                          ? 'bg-violet-600 border-violet-500 shadow-md shadow-violet-500/30 text-white'
                          : isPast
                          ? 'bg-slate-950 border-emerald-500 text-emerald-500'
                          : 'bg-slate-950 border-slate-800 text-slate-700'
                      }`}
                    >
                      {isPast ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <span className="text-[9px] font-bold">{idx + 1}</span>
                      )}
                    </motion.div>
                    
                    {/* Pulsing ring for active */}
                    {isActive && (
                      <span className="absolute inset-0 rounded-full border-2 border-violet-500/20 animate-ping pointer-events-none" />
                    )}
                  </div>

                  {/* Text Details */}
                  <div className="pt-2">
                    <h4
                      className={`text-sm font-bold transition-colors duration-300 ${
                        isActive ? 'text-violet-400' : isPast ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {step.label}
                    </h4>
                    <p className="text-xs text-slate-500 font-semibold">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: AI Activity Log Side Panel */}
          <div className="lg:col-span-5">
            <div className="glass-card rounded-2xl border border-slate-800 bg-slate-950/80 p-5 overflow-hidden shadow-2xl relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-violet-600/5 rounded-full blur-2xl pointer-events-none" />
              
              {/* Window Header */}
              <div className="flex items-center justify-between border-b border-slate-900 pb-3.5 mb-4">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-11 rounded-full bg-slate-900 border border-slate-800 flex items-center px-1">
                    <motion.div
                      animate={{ x: activeStep > 4 ? 20 : 0 }}
                      className={`h-4 w-4 rounded-full ${activeStep > 4 ? 'bg-violet-500' : 'bg-slate-700'}`}
                    />
                  </div>
                  <span className="text-xs font-bold text-slate-400">Autopilot Mode</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded uppercase">
                    Live Agent
                  </span>
                </div>
              </div>

              {/* Console logs */}
              <div className="font-mono text-xs space-y-3.5 min-h-[220px] bg-slate-950 p-4 rounded-xl border border-slate-900/60 shadow-inner">
                <div className="flex items-center gap-2 text-slate-500 border-b border-slate-900 pb-2 mb-2 font-sans font-semibold uppercase tracking-wider text-[10px]">
                  <Terminal className="h-3.5 w-3.5" />
                  <span>Agent Execution Console</span>
                </div>
                
                <AnimatePresence>
                  {logs.map((log, index) => (
                    <motion.div
                      key={log.msg}
                      initial={{ opacity: 0, x: -10 }}
                      animate={log.active ? { opacity: 1, x: 0 } : { opacity: 0.15 }}
                      transition={{ duration: 0.3 }}
                      className={`flex gap-3 leading-relaxed ${
                        log.active ? 'text-slate-350 font-medium' : 'text-slate-700'
                      }`}
                    >
                      <span className="text-violet-500 select-none font-bold">{log.time}</span>
                      <span className="flex-1">{log.msg}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
