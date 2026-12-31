'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { messagesApi } from '@/lib/api/messages';
import { Message } from '@/types';
import { PageHeader } from '@/components/shared/page-header';
import { useUIStore } from '@/stores/ui-store';
import { 
  Search, 
  Sparkles, 
  Check, 
  Edit2, 
  Mail, 
  Send, 
  MessageSquare, 
  RefreshCw,
  Loader2,
  Clock,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';

export default function MessagesListPage() {
  const queryClient = useQueryClient();
  const { addToast } = useUIStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [approvingId, setApprovingId] = useState<string | null>(null);

  // Queries
  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['messages'],
    queryFn: messagesApi.getMessages,
  });

  // Mutations
  const approveMutation = useMutation({
    mutationFn: messagesApi.approveMessage,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      addToast(`Greeting approved for ${data.contactName}!`, 'success');
      setApprovingId(null);
    },
    onError: () => {
      addToast('Failed to approve message.', 'error');
      setApprovingId(null);
    }
  });

  const handleApprove = (id: string) => {
    setApprovingId(id);
    approveMutation.mutate(id);
  };

  const getStatusBadge = (status: Message['status']) => {
    switch (status) {
      case 'draft':
        return <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900 border border-slate-800 text-slate-400">DRAFT</span>;
      case 'pending_approval':
        return <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 border border-amber-500/20 text-amber-400">PENDING</span>;
      case 'scheduled':
        return <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 border border-blue-500/20 text-blue-400">SCHEDULED</span>;
      case 'sent':
        return <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-450">SENT</span>;
      case 'failed':
        return <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/10 border border-red-500/20 text-red-450">FAILED</span>;
    }
  };

  const getChannelIcon = (channel: Message['deliveryChannel']) => {
    switch (channel) {
      case 'email': return <Mail className="h-4 w-4" />;
      case 'telegram': return <Send className="h-4 w-4" />;
      case 'whatsapp': return <MessageSquare className="h-4 w-4" />;
    }
  };

  const filteredMessages = messages.filter(m => {
    const matchSearch = m.contactName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        m.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'all' || m.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Message Drafts"
        description="Inspect generated greetings, approve pending messages, and view queue statuses."
      />

      {/* Control bar */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 bg-slate-950/40 p-4 border border-slate-900/60 rounded-2xl">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search bar */}
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search by recipient or content..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-850 rounded-xl py-2 pl-9 pr-4 text-xs sm:text-sm text-slate-200 focus:outline-none focus:border-violet-500/60"
            />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-900/50 border border-slate-850 rounded-xl py-2 px-3 text-xs sm:text-sm text-slate-350 focus:outline-none cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="pending_approval">Pending Approval</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Drafts</option>
              <option value="sent">Sent</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Message rows */}
      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-900/60 border border-slate-900 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filteredMessages.length === 0 ? (
        <div className="py-12 bg-slate-950/10 rounded-2xl border border-dashed border-slate-900 text-center">
          <p className="text-xs sm:text-sm text-slate-500 font-semibold">No message drafts matched your query.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMessages.map((msg) => {
            const dateStr = format(new Date(msg.scheduledFor), 'MMM d, yyyy');
            
            return (
              <div
                key={msg.id}
                className="glass-card rounded-2xl p-5 border border-slate-900 bg-slate-950/40 relative overflow-hidden flex flex-col md:flex-row justify-between gap-4 hover:border-slate-800 transition-colors"
              >
                {/* Content info */}
                <div className="space-y-3 flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-slate-900 border border-slate-850 flex items-center justify-center font-bold text-slate-400">
                      {msg.contactName[0]}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-200 text-sm flex items-center gap-2">
                        {msg.contactName}
                        {getStatusBadge(msg.status)}
                      </h4>
                      <p className="text-[10px] text-slate-500 font-semibold mt-0.5">
                        Scheduled delivery: {dateStr} via {msg.deliveryChannel.toUpperCase()}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-350 leading-relaxed max-w-2xl bg-slate-900/30 border border-slate-900/60 p-3 rounded-xl font-medium break-words">
                    "{msg.content}"
                  </p>
                </div>

                {/* Quick actions panel */}
                <div className="flex items-center md:flex-col justify-end md:justify-center gap-2 shrink-0 border-t md:border-t-0 md:border-l border-slate-900 pt-3 md:pt-0 md:pl-4">
                  {msg.status === 'pending_approval' && (
                    <button
                      onClick={() => handleApprove(msg.id)}
                      disabled={approvingId === msg.id}
                      className="text-xs font-bold bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 text-white px-3.5 py-2 rounded-xl flex items-center gap-1 shadow transition-all duration-200 active:scale-98 disabled:opacity-50 cursor-pointer w-full justify-center"
                    >
                      {approvingId === msg.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      Approve
                    </button>
                  )}

                  <Link
                    href={`/dashboard/messages/${msg.birthdayId}`} // Direct path to customization editor
                    className="text-xs font-bold text-slate-400 hover:text-slate-200 px-3.5 py-2 rounded-xl border border-slate-900 bg-slate-900/40 hover:bg-slate-900/90 transition-all flex items-center gap-1 shadow-inner active:scale-98 w-full justify-center"
                  >
                    <Edit2 className="h-3 w-3" />
                    Customize
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
