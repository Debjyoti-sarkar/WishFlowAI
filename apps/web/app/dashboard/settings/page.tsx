'use client';

import React, { useState } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { useUIStore } from '@/stores/ui-store';
import { PageHeader } from '@/components/shared/page-header';
import { TONES, LANGUAGES } from '@/lib/api/constants';
import { 
  User, 
  Settings as SettingsIcon, 
  Sparkles, 
  CreditCard, 
  Link2, 
  ShieldAlert, 
  Check, 
  Loader2,
  Calendar,
  Send,
  MessageSquare,
  Globe,
  Clock,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const { addToast } = useUIStore();
  const [activeTab, setActiveTab] = useState<'profile' | 'automation' | 'preferences' | 'integrations' | 'billing'>('profile');
  const [isSaving, setIsSaving] = useState(false);

  // Profile Form States
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');

  // Automation Form States
  const [approvalRequired, setApprovalRequired] = useState(user?.approvalRequired ?? true);
  const [autoSendEnabled, setAutoSendEnabled] = useState(user?.autoSendEnabled ?? false);
  const [defaultSendTime, setDefaultSendTime] = useState(user?.defaultSendTime || '09:00');

  // Preferences Form States
  const [defaultTone, setDefaultTone] = useState(user?.defaultTone || 'warm');
  const [defaultLanguage, setDefaultLanguage] = useState(user?.defaultLanguage || 'English');
  const [defaultChannel, setDefaultChannel] = useState(user?.defaultChannel || 'telegram');

  // Integrations Simulated Config States
  const [telegramToken, setTelegramToken] = useState('78192039:AAFd90Hdhg28Dh7s8shdyHGD8s2hsb9s');
  const [whatsappPhone, setWhatsappPhone] = useState('+91 98765 43210');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    updateUser({ name: profileName, email: profileEmail });
    setIsSaving(false);
    addToast('Profile changes saved!', 'success');
  };

  const handleSaveAutomation = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    updateUser({ approvalRequired, autoSendEnabled, defaultSendTime });
    setIsSaving(false);
    addToast('Automation configurations saved!', 'success');
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    updateUser({ defaultTone, defaultLanguage, defaultChannel });
    setIsSaving(false);
    addToast('Message preferences updated!', 'success');
  };

  const tabs = [
    { id: 'profile', name: 'Profile', icon: <User className="h-4 w-4" /> },
    { id: 'automation', name: 'Automation', icon: <SettingsIcon className="h-4 w-4" /> },
    { id: 'preferences', name: 'Preferences', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'integrations', name: 'Integrations', icon: <Link2 className="h-4 w-4" /> },
    { id: 'billing', name: 'Billing', icon: <CreditCard className="h-4 w-4" /> },
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your account profile, configure delivery defaults, and audit billing metrics."
      />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        
        {/* Sidebar Tabs */}
        <div className="md:col-span-3 bg-slate-950/40 p-2 border border-slate-900/60 rounded-2xl flex md:flex-col gap-1 overflow-x-auto">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer text-left w-full ${
                  active
                    ? 'bg-violet-650 text-white shadow-sm'
                    : 'text-slate-450 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                {tab.icon}
                {tab.name}
              </button>
            );
          })}
        </div>

        {/* Form Panel Content */}
        <div className="md:col-span-9">
          <div className="glass-card rounded-2xl p-6 border border-slate-900 bg-slate-950/40 min-h-[350px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.2 }}
              >
                
                {/* 1. PROFILE TAB */}
                {activeTab === 'profile' && (
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-200 border-b border-slate-900 pb-2 mb-4">Account Profile</h3>
                    
                    <div className="space-y-4 max-w-md">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Your Name</label>
                        <input
                          type="text"
                          required
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-250 focus:outline-none"
                        />
                      </div>
                      
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Email Address</label>
                        <input
                          type="email"
                          required
                          value={profileEmail}
                          onChange={(e) => setProfileEmail(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-250 focus:outline-none"
                        />
                      </div>

                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={isSaving}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 px-4 py-2.5 text-xs font-bold text-white shadow shadow-violet-600/10 cursor-pointer disabled:opacity-50"
                        >
                          {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          Save Changes
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* 2. AUTOMATION TAB */}
                {activeTab === 'automation' && (
                  <form onSubmit={handleSaveAutomation} className="space-y-6">
                    <h3 className="text-sm font-bold text-slate-200 border-b border-slate-900 pb-2 mb-4">Automation Settings</h3>
                    
                    <div className="space-y-4 max-w-md">
                      <div className="flex items-center justify-between bg-slate-900/30 p-3.5 border border-slate-900 rounded-xl">
                        <div>
                          <span className="text-xs font-bold text-slate-200 block">Approval Required</span>
                          <span className="text-[10px] text-slate-500 font-semibold leading-normal">Queue AI message drafts in overview for manual click review.</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setApprovalRequired(!approvalRequired)}
                          className="text-slate-500 hover:text-slate-350 cursor-pointer shrink-0 ml-4"
                        >
                          {approvalRequired ? <ToggleRight className="h-7 w-7 text-emerald-450" /> : <ToggleLeft className="h-7 w-7" />}
                        </button>
                      </div>

                      <div className="flex items-center justify-between bg-slate-900/30 p-3.5 border border-slate-900 rounded-xl">
                        <div>
                          <span className="text-xs font-bold text-slate-200 block">Autopilot Autopost</span>
                          <span className="text-[10px] text-slate-500 font-semibold leading-normal">Send greetings automatically on schedule if no edits are made.</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAutoSendEnabled(!autoSendEnabled)}
                          className="text-slate-500 hover:text-slate-350 cursor-pointer shrink-0 ml-4"
                        >
                          {autoSendEnabled ? <ToggleRight className="h-7 w-7 text-emerald-450" /> : <ToggleLeft className="h-7 w-7" />}
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-violet-400" /> Default Send Time
                        </label>
                        <input
                          type="time"
                          required
                          value={defaultSendTime}
                          onChange={(e) => setDefaultSendTime(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-200 focus:outline-none"
                        />
                      </div>

                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={isSaving}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 px-4 py-2.5 text-xs font-bold text-white shadow shadow-violet-600/10 cursor-pointer disabled:opacity-50"
                        >
                          {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          Save Configuration
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* 3. PREFERENCES TAB */}
                {activeTab === 'preferences' && (
                  <form onSubmit={handleSavePreferences} className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-200 border-b border-slate-900 pb-2 mb-4">Message Preferences</h3>
                    
                    <div className="space-y-4 max-w-md">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Default Writing Tone</label>
                        <select
                          value={defaultTone}
                          onChange={(e) => setDefaultTone(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs font-bold text-slate-350 focus:outline-none cursor-pointer"
                        >
                          {TONES.map(t => (
                            <option key={t.id} value={t.id}>{t.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Default Language</label>
                        <select
                          value={defaultLanguage}
                          onChange={(e) => setDefaultLanguage(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs font-bold text-slate-350 focus:outline-none cursor-pointer"
                        >
                          {LANGUAGES.map(l => (
                            <option key={l.code} value={l.name}>{l.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Default Channel</label>
                        <select
                          value={defaultChannel}
                          onChange={(e) => setDefaultChannel(e.target.value as any)}
                          className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs font-bold text-slate-350 focus:outline-none cursor-pointer"
                        >
                          <option value="whatsapp">WhatsApp</option>
                          <option value="telegram">Telegram</option>
                          <option value="email">Email</option>
                        </select>
                      </div>

                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={isSaving}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 px-4 py-2.5 text-xs font-bold text-white shadow shadow-violet-600/10 cursor-pointer disabled:opacity-50"
                        >
                          {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          Save Preferences
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* 4. INTEGRATIONS TAB */}
                {activeTab === 'integrations' && (
                  <div className="space-y-6">
                    <h3 className="text-sm font-bold text-slate-200 border-b border-slate-900 pb-2 mb-4">Channel Credentials</h3>
                    
                    <div className="space-y-5 max-w-xl">
                      {/* Telegram Bot configuration */}
                      <div className="bg-slate-900/35 border border-slate-900 rounded-2xl p-4.5 space-y-3">
                        <div className="flex justify-between items-center pb-2 border-b border-slate-900">
                          <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                            <Send className="h-4 w-4 text-cyan-400" /> Telegram Channel bot
                          </span>
                          <span className="text-[9px] font-bold text-emerald-450 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">Connected</span>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Bot Token API key</label>
                          <input
                            type="password"
                            value={telegramToken}
                            onChange={(e) => setTelegramToken(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-900 rounded-xl p-2.5 text-xs text-slate-450 font-mono focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* WhatsApp Business API */}
                      <div className="bg-slate-900/35 border border-slate-900 rounded-2xl p-4.5 space-y-3">
                        <div className="flex justify-between items-center pb-2 border-b border-slate-900">
                          <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                            <MessageSquare className="h-4 w-4 text-green-400" /> WhatsApp Sandbox phone
                          </span>
                          <span className="text-[9px] font-bold text-emerald-450 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">Connected</span>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Gateway Sender Phone</label>
                          <input
                            type="text"
                            value={whatsappPhone}
                            onChange={(e) => setWhatsappPhone(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-900 rounded-xl p-2.5 text-xs text-slate-450 font-mono focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 5. BILLING TAB */}
                {activeTab === 'billing' && (
                  <div className="space-y-6">
                    <h3 className="text-sm font-bold text-slate-200 border-b border-slate-900 pb-2 mb-4">Plan & Billing</h3>
                    
                    <div className="space-y-4 max-w-md">
                      <div className="bg-slate-900/30 p-4 border border-slate-900 rounded-2xl space-y-2 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-violet-600/5 rounded-full blur-xl" />
                        <span className="text-[9px] font-extrabold bg-violet-650 text-white px-2.5 py-1 rounded uppercase tracking-wider block w-fit">
                          {user?.plan.toUpperCase() || 'PRO'} PLAN
                        </span>
                        <h4 className="text-lg font-extrabold text-slate-200 mt-2">$9.00 / month</h4>
                        <p className="text-[10px] text-slate-500 leading-normal font-semibold">
                          Active since June 2026. Next billing date: July 21, 2026. Billed to Visa *4242.
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Usage metrics</span>
                        <div className="space-y-1.5 text-xs font-semibold">
                          <div className="flex justify-between">
                            <span className="text-slate-450">Contacts quota</span>
                            <span className="text-slate-300">12 / Unlimited</span>
                          </div>
                          <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-900">
                            <div className="h-full w-1/12 bg-violet-500 rounded-full" />
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-900/60 flex gap-3">
                        <button className="text-xs font-bold bg-slate-900 hover:bg-slate-850 text-slate-350 border border-slate-850 px-4 py-2.5 rounded-xl transition-all cursor-pointer">
                          Update Card
                        </button>
                        <button className="text-xs font-bold text-red-500 hover:text-red-400 px-4 py-2.5 rounded-xl hover:bg-red-500/5 transition-all cursor-pointer">
                          Cancel Subscription
                        </button>
                      </div>
                    </div>
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          </div>
        </div>

      </div>
    </div>
  );
}
