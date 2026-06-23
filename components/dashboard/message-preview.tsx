'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Message } from '@/types';
import { messagesApi } from '@/lib/api/messages';
import { useUIStore } from '@/stores/ui-store';
import { Sparkles, Check, Edit2, Loader2, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';

interface MessagePreviewProps {
  messages: Message[];
  refetch: () => void;
  loading?: boolean;
}

export const MessagePreview: React.FC<MessagePreviewProps> = ({ 
  messages, 
  refetch, 
  loading = false 
}) => {
  const { addToast } = useUIStore();
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const pendingMessages = messages.filter(m => m.status === 'pending_approval');

  const handleApprove = async (id: string, name: string) => {
    try {
      setApprovingId(id);
      await messagesApi.approveMessage(id);
      addToast(`Birthday wish approved for ${name}! Scheduled to deliver on time.`, 'success');
      refetch();
    } catch (err) {
      addToast('Failed to approve message. Please try again.', 'error');
    } finally {
      setApprovingId(null);
    }
  };

  if (loading) {
    return (
      <div className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 p-5 space-y-4">
        <h4 className="text-sm font-bold text-slate-300">Needs Approval</h4>
        <div className="h-32 bg-slate-900/60 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 p-5 space-y-4 flex flex-col justify-between h-full">
      <div className="space-y-4">
        <div className="flex justify-between items-center pb-2 border-b border-slate-900/40">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-violet-400" />
            <h4 className="text-sm font-bold text-slate-200">Needs Approval</h4>
          </div>
          <span className="text-[10px] font-extrabold bg-amber-500/10 border border-amber-500/20 text-amber-450 px-2 py-0.5 rounded uppercase tracking-wider">
            {pendingMessages.length} Pending
          </span>
        </div>

        {pendingMessages.length === 0 ? (
          <div className="text-center py-8 space-y-2">
            <div className="h-10 w-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto text-emerald-400">
              <Check className="h-5 w-5" />
            </div>
            <p className="text-xs text-slate-400 font-medium">All caught up! No messages need approval.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingMessages.slice(0, 1).map((msg) => (
              <div key={msg.id} className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h5 className="text-xs font-bold text-slate-200">{msg.contactName}</h5>
                    <p className="text-[10px] text-slate-500 font-semibold">
                      Deliver via {msg.deliveryChannel.charAt(0).toUpperCase() + msg.deliveryChannel.slice(1)} • {format(new Date(msg.scheduledFor), 'MMM d, h:mm a')}
                    </p>
                  </div>
                  <span className="text-[9px] font-bold text-violet-400 uppercase tracking-widest bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded">
                    {msg.tone} tone
                  </span>
                </div>

                <div className="bg-slate-900/90 border border-slate-850 p-3.5 rounded-xl text-xs text-slate-350 leading-relaxed font-medium min-h-[70px] max-h-36 overflow-y-auto">
                  {msg.content}
                </div>

                <div className="flex justify-end items-center gap-2 pt-2">
                  <Link
                    href={`/dashboard/messages/${msg.id}`}
                    className="text-xs font-bold text-slate-400 hover:text-slate-200 px-3.5 py-2.5 rounded-xl border border-slate-900 bg-slate-900/40 hover:bg-slate-900/90 transition-all flex items-center gap-1 shadow-inner active:scale-98"
                  >
                    <Edit2 className="h-3 w-3" />
                    Customize
                  </Link>
                  <button
                    onClick={() => handleApprove(msg.id, msg.contactName)}
                    disabled={approvingId === msg.id}
                    className="text-xs font-bold bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 text-white px-4 py-2.5 rounded-xl shadow-lg shadow-violet-600/10 hover:shadow-violet-600/25 flex items-center gap-1 transition-all active:scale-98 disabled:opacity-50 cursor-pointer"
                  >
                    {approvingId === msg.id ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Approving...
                      </>
                    ) : (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Approve Send
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
            
            {pendingMessages.length > 1 && (
              <Link
                href="/dashboard/messages"
                className="block text-center text-[10px] font-bold text-slate-450 hover:text-slate-350 transition-colors pt-2"
              >
                + {pendingMessages.length - 1} other message(s) await approval
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
