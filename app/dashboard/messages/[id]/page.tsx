'use client';

import React, { useState, useEffect, use } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { birthdaysApi } from '@/lib/api/birthdays';
import { contactsApi } from '@/lib/api/contacts';
import { messagesApi } from '@/lib/api/messages';
import { deliveryApi } from '@/lib/api/delivery';
import { Message, Contact, Birthday } from '@/types';
import { TONES } from '@/lib/api/constants';
import { useUIStore } from '@/stores/ui-store';
import { PageHeader } from '@/components/shared/page-header';
import { LoadingScreen } from '@/components/shared/loading-screen';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  Sparkles, 
  Mail, 
  Send, 
  MessageSquare, 
  RefreshCw, 
  ChevronRight, 
  Check, 
  Save, 
  Smile, 
  ArrowRight,
  Loader2,
  Calendar,
  ToggleLeft,
  ToggleRight,
  Globe
} from 'lucide-react';
import { format } from 'date-fns';

export default function MessageWorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addToast } = useUIStore();

  // Selected Option index (0, 1, 2)
  const [optionIndex, setOptionIndex] = useState(0);
  const [editorText, setEditorText] = useState('');
  const [selectedTone, setSelectedTone] = useState('warm');
  const [selectedChannel, setSelectedChannel] = useState<'whatsapp' | 'telegram' | 'email'>('whatsapp');
  const [previewTab, setPreviewTab] = useState<'whatsapp' | 'telegram' | 'email'>('whatsapp');
  const [sendTime, setSendTime] = useState('09:00');
  const [sendDate, setSendDate] = useState('2026-06-24');
  const [isAutomated, setIsAutomated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Queries
  const { data: birthdays = [], isLoading: birthdaysLoading } = useQuery({
    queryKey: ['birthdays'],
    queryFn: birthdaysApi.getUpcomingBirthdays,
  });

  const { data: contacts = [], isLoading: contactsLoading } = useQuery({
    queryKey: ['contacts'],
    queryFn: contactsApi.getContacts,
  });

  // Find matches
  const birthday = birthdays.find(b => b.id === resolvedParams.id);
  const contact = birthday ? contacts.find(c => c.id === birthday.contactId) : null;

  // AI draft variations
  const [variations, setVariations] = useState<Message[]>([]);

  // Initial trigger to generate options
  useEffect(() => {
    if (birthday && contact && variations.length === 0) {
      handleGenerate();
    }
  }, [birthday, contact]);

  // Load selected option into editor
  useEffect(() => {
    if (variations.length > 0 && variations[optionIndex]) {
      setEditorText(variations[optionIndex].content);
      setSelectedTone(variations[optionIndex].tone);
      setSelectedChannel(variations[optionIndex].deliveryChannel);
    }
  }, [variations, optionIndex]);

  // Trigger AI generation
  const handleGenerate = async () => {
    if (!birthday || !contact) return;
    try {
      setIsGenerating(true);
      const drafts = await messagesApi.generateMessage({
        contactId: contact.id,
        birthdayId: birthday.id,
        contactName: contact.name,
        tone: selectedTone,
        language: contact.language,
        interests: contact.tags,
        notes: contact.notes
      });
      setVariations(drafts);
      setOptionIndex(0);
    } catch (err) {
      addToast('Failed to generate AI drafts.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  // Quick AI modifiers
  const handleModifyMessage = (action: 'shorter' | 'emotional' | 'spanish' | 'hindi') => {
    let currentText = editorText;
    if (action === 'shorter') {
      currentText = currentText.split('.').slice(0, 2).join('.') + '! 🎉';
      addToast('Draft truncated successfully.', 'info');
    } else if (action === 'emotional') {
      currentText = `✨ Sending you all my heart and love on your special day! ✨ ` + currentText + ` 🥰💖`;
      addToast('Emotional warmth added.', 'info');
    } else if (action === 'spanish') {
      currentText = `¡Feliz cumpleaños, ${contact?.name}! 🎂 Que todos tus deseos se cumplan hoy. ` + currentText;
      addToast('Greeting translated to Spanish.', 'info');
    } else if (action === 'hindi') {
      currentText = `प्रिय ${contact?.name}, आपको जन्मदिन की हार्दिक शुभकामनाएं! 🌸 ` + currentText;
      addToast('Greeting translated to Hindi.', 'info');
    }
    setEditorText(currentText);
  };

  // Mutations
  const saveMutation = useMutation({
    mutationFn: ({ id, content, status, channel, time }: { id: string; content: string; status: Message['status']; channel: any; time: string }) => 
      messagesApi.saveMessageDraft(id, content, status, channel, time),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['delivery-logs'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      addToast(`Greeting saved! Status: ${data.status.toUpperCase()}`, 'success');
      router.push('/dashboard');
    },
    onError: () => addToast('Failed to save message draft.', 'error')
  });

  const testMutation = useMutation({
    mutationFn: async (channel: 'email' | 'telegram' | 'whatsapp') => {
      if (!contact) return false;
      if (channel === 'email') {
        return deliveryApi.testEmail(contact.email, editorText);
      } else if (channel === 'telegram') {
        return deliveryApi.testTelegram(contact.phone, editorText);
      } else {
        return deliveryApi.testWhatsapp(contact.phone, editorText);
      }
    },
    onSuccess: (_, variables) => {
      addToast(`Instant test ${variables} message dispatched to ${contact?.name}!`, 'success');
    },
    onError: () => addToast('Failed to dispatch test send.', 'error')
  });

  const handleSave = (status: Message['status']) => {
    if (!birthday) return;
    const msgId = variations[optionIndex]?.id || `m-draft-${Date.now()}`;
    const isoDateTime = `${sendDate}T${sendTime}:00Z`;

    saveMutation.mutate({
      id: msgId,
      content: editorText,
      status,
      channel: selectedChannel,
      time: isoDateTime
    });
  };

  if (birthdaysLoading || contactsLoading) {
    return <LoadingScreen message="Spinning AI language model..." />;
  }

  if (!birthday || !contact) {
    return (
      <div className="space-y-4 py-12 text-center">
        <p className="text-sm font-semibold text-slate-400">Birthday details not found.</p>
        <Link href="/dashboard" className="text-xs font-bold text-violet-400">Back to dashboard</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-350 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to overview
        </Link>
      </div>

      <PageHeader
        title={`Customize Message: ${birthday.contactName}`}
        description="Rewrite drafts, preview device frames, and configure delivery targets."
      />

      {/* Main workspace panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* PANEL 1: LEFT CONTEXT PANEL (3 cols) */}
        <div className="lg:col-span-3 space-y-5">
          <div className="glass-card rounded-2xl p-5 border border-slate-900 bg-slate-950/40 space-y-4 h-full flex flex-col justify-between">
            <div className="space-y-4">
              <h4 className="text-xs font-extrabold text-slate-500 uppercase tracking-widest border-b border-slate-900/60 pb-2">
                Recipient File
              </h4>
              
              <div className="space-y-3">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">Relationship</span>
                  <span className="text-xs font-bold text-slate-300">{contact.relationship.toUpperCase()}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">Preferred Language</span>
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1 mt-0.5">
                    <Globe className="h-3.5 w-3.5 text-violet-400" />
                    {contact.language}
                  </span>
                </div>
                {contact.tags.length > 0 && (
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider mb-1">Interests & Hobbies</span>
                    <div className="flex flex-wrap gap-1">
                      {contact.tags.map(t => (
                        <span key={t} className="text-[9px] font-bold bg-slate-900 border border-slate-850 px-2 py-0.5 rounded text-slate-400">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {contact.notes && (
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">AI Prompts / Notes</span>
                    <p className="text-[11px] text-slate-450 leading-relaxed font-semibold italic mt-1 bg-slate-900/30 p-2.5 rounded-lg border border-slate-900">
                      "{contact.notes}"
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Tone Selector */}
            <div className="space-y-2 border-t border-slate-900/85 pt-4">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Writing Tone</label>
              <select
                value={selectedTone}
                onChange={(e) => setSelectedTone(e.target.value)}
                className="w-full bg-slate-900 border border-slate-850 rounded-xl p-2.5 text-xs font-bold text-slate-300 focus:outline-none cursor-pointer"
              >
                {TONES.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* PANEL 2: CENTER AI EDITOR PANEL (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="glass-card rounded-2xl p-5 border border-slate-900 bg-slate-950/40 space-y-4 h-full flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-slate-900/40">
                <h4 className="text-xs font-extrabold text-slate-500 uppercase tracking-widest">
                  AI Draft variations
                </h4>
                
                {/* Regenerate triggers */}
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="text-[10px] font-bold text-violet-400 hover:text-violet-300 flex items-center gap-1 cursor-pointer disabled:opacity-55"
                >
                  <RefreshCw className={`h-3 w-3 ${isGenerating ? 'animate-spin' : ''}`} />
                  Regenerate
                </button>
              </div>

              {/* Variations selector tab pills */}
              {isGenerating ? (
                <div className="h-10 bg-slate-900 border border-slate-900 rounded-xl animate-pulse" />
              ) : (
                <div className="grid grid-cols-3 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-900">
                  {variations.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setOptionIndex(i)}
                      className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                        optionIndex === i
                          ? 'bg-violet-650 text-white shadow-sm'
                          : 'text-slate-500 hover:text-slate-350'
                      }`}
                    >
                      Option {i + 1}
                    </button>
                  ))}
                </div>
              )}

              {/* Textarea Editor Box */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex justify-between">
                  <span>Draft Editor</span>
                  <span>{editorText.length} characters</span>
                </label>
                
                {isGenerating ? (
                  <div className="h-32 bg-slate-900 rounded-xl animate-pulse border border-slate-900" />
                ) : (
                  <textarea
                    value={editorText}
                    onChange={(e) => setEditorText(e.target.value)}
                    className="w-full h-36 bg-slate-900 border border-slate-850 rounded-xl p-3.5 text-xs sm:text-sm text-slate-200 focus:outline-none focus:border-violet-500/60 leading-relaxed resize-none"
                  />
                )}
              </div>

              {/* AI Modifiers toolbar */}
              <div className="space-y-2 pt-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">AI Quick Tweaks</span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => handleModifyMessage('shorter')}
                    className="text-[10px] font-bold border border-slate-850 bg-slate-900 hover:bg-slate-850 px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-slate-250 cursor-pointer"
                  >
                    ✂️ Shorten
                  </button>
                  <button
                    onClick={() => handleModifyMessage('emotional')}
                    className="text-[10px] font-bold border border-slate-850 bg-slate-900 hover:bg-slate-850 px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-slate-250 cursor-pointer"
                  >
                    💖 More Warmth
                  </button>
                  <button
                    onClick={() => handleModifyMessage('spanish')}
                    className="text-[10px] font-bold border border-slate-850 bg-slate-900 hover:bg-slate-850 px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-slate-250 cursor-pointer"
                  >
                    🇪🇸 Spanish
                  </button>
                  <button
                    onClick={() => handleModifyMessage('hindi')}
                    className="text-[10px] font-bold border border-slate-850 bg-slate-900 hover:bg-slate-850 px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-slate-250 cursor-pointer"
                  >
                    🇮🇳 Hindi
                  </button>
                </div>
              </div>
            </div>

            {/* Save/Approve footer */}
            <div className="flex gap-2.5 pt-4 border-t border-slate-900 mt-4">
              <button
                onClick={() => handleSave('draft')}
                disabled={saveMutation.isPending}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 py-3 text-xs font-bold text-slate-300 hover:text-slate-100 transition-colors cursor-pointer"
              >
                <Save className="h-4 w-4" /> Save Draft
              </button>
              <button
                onClick={() => handleSave('scheduled')}
                disabled={saveMutation.isPending}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 py-3 text-xs font-bold text-white shadow shadow-violet-600/10 cursor-pointer"
              >
                <Check className="h-4 w-4" /> Approve Send
              </button>
            </div>
          </div>
        </div>

        {/* PANEL 3: RIGHT CHANNEL PREVIEW & SCHEDULING (4 cols) */}
        <div className="lg:col-span-4 space-y-5">
          <div className="glass-card rounded-2xl p-5 border border-slate-900 bg-slate-950/40 space-y-4 h-full flex flex-col justify-between">
            <div className="space-y-4">
              {/* Header */}
              <div className="flex justify-between items-center pb-2 border-b border-slate-900/40">
                <h4 className="text-xs font-extrabold text-slate-500 uppercase tracking-widest">
                  Live Preview compose
                </h4>
                
                {/* Select channel */}
                <div className="flex bg-slate-900 border border-slate-850 p-0.5 rounded-lg">
                  {(['whatsapp', 'telegram', 'email'] as const).map(c => (
                    <button
                      key={c}
                      onClick={() => {
                        setSelectedChannel(c);
                        setPreviewTab(c);
                      }}
                      className={`p-1 rounded transition-colors cursor-pointer ${
                        selectedChannel === c ? 'bg-slate-800 text-white' : 'text-slate-550'
                      }`}
                    >
                      {c === 'whatsapp' ? (
                        <MessageSquare className="h-3 w-3" />
                      ) : c === 'telegram' ? (
                        <Send className="h-3 w-3" />
                      ) : (
                        <Mail className="h-3 w-3" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat wallpaper compose previews */}
              <div className="bg-slate-950 rounded-2xl border border-slate-900 overflow-hidden shadow-inner flex flex-col min-h-[170px] relative">
                
                {/* WHATSAPP PREVIEW */}
                {previewTab === 'whatsapp' && (
                  <div className="flex-1 flex flex-col bg-[#0b141a] text-white">
                    {/* Header whatsapp compose */}
                    <div className="bg-[#1f2c34] px-3.5 py-2 flex items-center gap-2 border-b border-slate-900">
                      <div className="h-6 w-6 rounded-full bg-slate-850 flex items-center justify-center font-bold text-[10px] text-slate-450">
                        {birthday.contactName[0]}
                      </div>
                      <span className="text-[10px] font-bold text-slate-200">{birthday.contactName}</span>
                    </div>
                    {/* Chat bubbles wall */}
                    <div className="flex-1 p-3 flex flex-col justify-end gap-2 bg-[#0b141a]/95 relative min-h-[120px]">
                      {/* Grid noise pattern simulation */}
                      <div className="absolute inset-0 dot-pattern opacity-10 pointer-events-none" />
                      
                      <div className="relative max-w-[85%] bg-[#005c4b] text-[11px] text-slate-100 p-2.5 rounded-xl self-end rounded-tr-none shadow-md">
                        <p className="leading-relaxed whitespace-pre-wrap font-medium">{editorText}</p>
                        <span className="block text-[8px] text-emerald-450 text-right mt-1.5 font-bold">09:00 AM ✓✓</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* TELEGRAM PREVIEW */}
                {previewTab === 'telegram' && (
                  <div className="flex-1 flex flex-col bg-[#17212b] text-white">
                    {/* Header telegram compose */}
                    <div className="bg-[#242f3d] px-3.5 py-2 flex items-center gap-2 border-b border-slate-950">
                      <div className="h-6 w-6 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px] text-slate-400">
                        {birthday.contactName[0]}
                      </div>
                      <span className="text-[10px] font-bold text-slate-200">{birthday.contactName}</span>
                    </div>
                    {/* Chat bubble */}
                    <div className="flex-1 p-3 flex flex-col justify-end gap-2 min-h-[120px]">
                      <div className="max-w-[85%] bg-[#182533] border border-slate-850 text-[11px] text-slate-200 p-2.5 rounded-xl self-start rounded-tl-none shadow-md">
                        <p className="leading-relaxed whitespace-pre-wrap font-medium">{editorText}</p>
                        <span className="block text-[8px] text-slate-500 text-right mt-1.5 font-bold">09:00 AM</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* EMAIL PREVIEW */}
                {previewTab === 'email' && (
                  <div className="flex-1 flex flex-col bg-[#0b1020] text-slate-350 text-[10px] font-medium leading-normal p-3.5 space-y-2 min-h-[170px]">
                    <div className="flex gap-2 border-b border-slate-900 pb-1.5">
                      <span className="text-slate-500">To:</span>
                      <span className="text-slate-300 font-bold">{contact.email}</span>
                    </div>
                    <div className="flex gap-2 border-b border-slate-900 pb-1.5">
                      <span className="text-slate-500">Subject:</span>
                      <span className="text-slate-300 font-bold">Happy Birthday, {birthday.contactName}! 🎂</span>
                    </div>
                    <div className="flex-1 pt-1 overflow-y-auto leading-relaxed text-slate-400 max-h-24 whitespace-pre-wrap italic">
                      {editorText}
                    </div>
                  </div>
                )}

              </div>

              {/* Dispatch trigger test */}
              <button
                onClick={() => testMutation.mutate(selectedChannel)}
                disabled={testMutation.isPending}
                className="w-full inline-flex items-center justify-center gap-1.5 border border-slate-900 bg-slate-950 hover:bg-slate-900 px-3.5 py-2.5 rounded-xl text-[10px] font-bold text-slate-450 hover:text-slate-350 cursor-pointer disabled:opacity-50"
              >
                {testMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Send Test Greeting
              </button>
            </div>

            {/* Scheduling Config */}
            <div className="space-y-4 border-t border-slate-900/80 pt-4">
              <h5 className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest">
                Delivery Settings
              </h5>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Date</label>
                  <input
                    type="date"
                    value={sendDate}
                    onChange={(e) => setSendDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Time</label>
                  <input
                    type="time"
                    value={sendTime}
                    onChange={(e) => setSendTime(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between bg-slate-900/40 p-3 border border-slate-900 rounded-xl">
                <div>
                  <span className="text-[11px] font-bold text-slate-200 block">Autopilot Autopost</span>
                  <span className="text-[9px] text-slate-550 leading-none">Deliver wish without confirmation</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAutomated(!isAutomated)}
                  className="text-slate-500 hover:text-slate-350 cursor-pointer"
                >
                  {isAutomated ? (
                    <ToggleRight className="h-7 w-7 text-emerald-450" />
                  ) : (
                    <ToggleLeft className="h-7 w-7" />
                  )}
                </button>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
