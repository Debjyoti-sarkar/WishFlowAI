'use client';

import React, { use } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { birthdaysApi } from '@/lib/api/birthdays';
import { contactsApi } from '@/lib/api/contacts';
import { messagesApi } from '@/lib/api/messages';
import { useUIStore } from '@/stores/ui-store';
import { PageHeader } from '@/components/shared/page-header';
import { LoadingScreen } from '@/components/shared/loading-screen';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  Calendar, 
  Sparkles, 
  Mail, 
  Send, 
  MessageSquare, 
  Tag, 
  FileText, 
  Check, 
  ChevronRight, 
  ToggleLeft, 
  ToggleRight,
  RefreshCw
} from 'lucide-react';
import { format } from 'date-fns';
import { Birthday, Contact } from '@/types';

export default function BirthdayDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addToast } = useUIStore();

  // Queries
  const { data: birthdays = [], isLoading: birthdaysLoading } = useQuery({
    queryKey: ['birthdays'],
    queryFn: birthdaysApi.getUpcomingBirthdays,
  });

  const { data: contacts = [], isLoading: contactsLoading } = useQuery({
    queryKey: ['contacts'],
    queryFn: contactsApi.getContacts,
  });

  const { data: messages = [], isLoading: messagesLoading } = useQuery({
    queryKey: ['messages'],
    queryFn: messagesApi.getMessages,
  });

  // Find matches
  const birthday = birthdays.find(b => b.id === resolvedParams.id);
  const contact = birthday ? contacts.find(c => c.id === birthday.contactId) : null;
  const birthdayMessages = birthday ? messages.filter(m => m.birthdayId === birthday.id) : [];

  // Mutations
  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Birthday> }) => 
      birthdaysApi.updateBirthday(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['birthdays'] });
      addToast('Autopilot preferences updated!', 'success');
    },
  });

  const handleToggleAutopilot = () => {
    if (!birthday) return;
    updateMutation.mutate({
      id: birthday.id,
      updates: { isAutomated: !birthday.isAutomated }
    });
  };

  const getChannelIcon = (channel: 'email' | 'telegram' | 'whatsapp') => {
    switch (channel) {
      case 'email': return <Mail className="h-4 w-4" />;
      case 'telegram': return <Send className="h-4 w-4" />;
      case 'whatsapp': return <MessageSquare className="h-4 w-4" />;
    }
  };

  if (birthdaysLoading || contactsLoading || messagesLoading) {
    return <LoadingScreen message="Retrieving contact file..." />;
  }

  if (!birthday || !contact) {
    return (
      <div className="space-y-4 py-12 text-center">
        <p className="text-sm font-semibold text-slate-400">Birthday record not found.</p>
        <Link href="/dashboard/birthdays" className="text-xs font-bold text-violet-400">Back to list</Link>
      </div>
    );
  }

  const birthDateObj = new Date(birthday.birthDate);
  const formattedBirthDate = format(birthDateObj, 'MMMM d, yyyy');

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div>
        <Link
          href="/dashboard/birthdays"
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-350 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to list
        </Link>
      </div>

      <PageHeader
        title={birthday.contactName}
        description={`${contact.relationship.charAt(0).toUpperCase() + contact.relationship.slice(1)} • Preferred Language: ${contact.language}`}
      >
        <Link
          href={`/dashboard/messages/${birthday.id}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 text-xs font-bold text-white px-4 py-2.5 shadow-lg shadow-violet-600/10 transition-all duration-200 active:scale-98"
        >
          <Sparkles className="h-4 w-4 animate-pulse" /> Customize Message
        </Link>
      </PageHeader>

      {/* Grid Layout Details */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left Column: Profile Card & Notes */}
        <div className="md:col-span-8 space-y-6">
          
          {/* Card Overview */}
          <div className="glass-card rounded-2xl p-6 border border-slate-900 bg-slate-950/40 grid grid-cols-1 sm:grid-cols-2 gap-6">
            
            {/* Birthday details */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={`h-12 w-12 rounded-2xl bg-gradient-to-tr ${contact.avatarColor} flex items-center justify-center font-extrabold text-sm text-white shadow`}>
                  {birthday.contactName[0]}
                </div>
                <div>
                  <h4 className="font-bold text-slate-200 text-sm">Contact Card</h4>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{contact.email}</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-slate-500">Birth Date:</span>
                  <span className="text-slate-300">{formattedBirthDate}</span>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-slate-500">Current Age:</span>
                  <span className="text-slate-300">{birthday.age} years old</span>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-slate-500">Channel Mode:</span>
                  <span className="text-slate-300 flex items-center gap-1">
                    {getChannelIcon(birthday.preferredChannel)}
                    {birthday.preferredChannel.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            {/* Countdown and Autopilot panel */}
            <div className="bg-slate-900/40 border border-slate-900 rounded-xl p-4 flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Countdown</span>
                <span className="text-xs font-extrabold text-violet-400">
                  {birthday.daysRemaining === 0 ? 'Today 🎉' : `In ${birthday.daysRemaining} days`}
                </span>
              </div>
              
              <div className="flex items-center justify-between border-t border-slate-900/80 pt-3 mt-4">
                <div>
                  <span className="text-xs font-bold text-slate-200 block">Autopilot Autopost</span>
                  <span className="text-[9px] text-slate-500 font-medium">Deliver without verification</span>
                </div>
                <button
                  type="button"
                  onClick={handleToggleAutopilot}
                  className="text-slate-500 hover:text-slate-350 cursor-pointer"
                >
                  {birthday.isAutomated ? (
                    <ToggleRight className="h-7 w-7 text-emerald-450" />
                  ) : (
                    <ToggleLeft className="h-7 w-7" />
                  )}
                </button>
              </div>
            </div>

          </div>

          {/* Notes & context */}
          <div className="glass-card rounded-2xl p-6 border border-slate-900 bg-slate-950/40 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-900/40">
              <FileText className="h-4.5 w-4.5 text-slate-500" />
              <h4 className="text-sm font-bold text-slate-200">Relationship Notes & Hobbies</h4>
            </div>

            <div className="space-y-4">
              {/* Tags */}
              <div className="flex flex-wrap gap-2">
                {contact.tags.map(t => (
                  <span key={t} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-bold text-slate-400">
                    <Tag className="h-3 w-3" />
                    {t}
                  </span>
                ))}
              </div>

              {/* Note text */}
              <p className="text-xs sm:text-sm text-slate-350 leading-relaxed bg-slate-900/40 border border-slate-900 p-4 rounded-xl font-medium">
                {contact.notes || "No special instructions provided. Set notes to help AI personalize messages!"}
              </p>
            </div>
          </div>

        </div>

        {/* Right Column: AI Message History */}
        <div className="md:col-span-4">
          <div className="glass-card rounded-2xl p-6 border border-slate-900 bg-slate-950/40 space-y-4 h-full">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-900/40">
              <Sparkles className="h-4.5 w-4.5 text-slate-500" />
              <h4 className="text-sm font-bold text-slate-200">Wishes History</h4>
            </div>

            {birthdayMessages.length === 0 ? (
              <p className="text-center text-xs text-slate-500 py-12">No wishes sent or generated yet.</p>
            ) : (
              <div className="space-y-3.5">
                {birthdayMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="p-3 rounded-xl border border-slate-900 bg-slate-900/30 space-y-2 text-xs"
                  >
                    <div className="flex justify-between items-center">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        msg.status === 'sent'
                          ? 'bg-emerald-500/10 text-emerald-450 border border-emerald-500/20'
                          : msg.status === 'scheduled'
                          ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          : 'bg-slate-900 text-slate-550 border border-slate-800'
                      }`}>
                        {msg.status}
                      </span>
                      <span className="text-[9px] text-slate-500 font-semibold">
                        {format(new Date(msg.lastUpdated), 'MMM d, yyyy')}
                      </span>
                    </div>

                    <p className="text-slate-400 leading-relaxed break-words font-medium">
                      "{msg.content}"
                    </p>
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
