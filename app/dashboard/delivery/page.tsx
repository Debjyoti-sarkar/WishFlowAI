'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { deliveryApi } from '@/lib/api/delivery';
import { DeliveryLog } from '@/types';
import { PageHeader } from '@/components/shared/page-header';
import { useUIStore } from '@/stores/ui-store';
import { 
  Search, 
  Mail, 
  Send, 
  MessageSquare, 
  RefreshCw, 
  Check, 
  AlertTriangle, 
  Loader2, 
  X,
  FileText,
  Clock,
  Terminal,
  HelpCircle
} from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

export default function DeliveryHistoryPage() {
  const queryClient = useQueryClient();
  const { addToast } = useUIStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [channelFilter, setChannelFilter] = useState<string>('all');

  // Drawer state
  const [selectedLog, setSelectedLog] = useState<DeliveryLog | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  // Queries
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['delivery-logs'],
    queryFn: deliveryApi.getHistory,
  });

  // Mutations
  const retryMutation = useMutation({
    mutationFn: deliveryApi.retryDelivery,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-logs'] });
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      addToast('Message delivery retried successfully! Sent.', 'success');
      setRetryingId(null);
      
      // If the retried log is currently selected in drawer, update the drawer view
      if (selectedLog) {
        setSelectedLog(prev => prev ? { ...prev, status: 'delivered', errorMessage: undefined } : null);
      }
    },
    onError: () => {
      addToast('Retry failed. Please check channel credentials.', 'error');
      setRetryingId(null);
    }
  });

  const handleRetry = (e: React.MouseEvent, logId: string) => {
    e.stopPropagation(); // Avoid opening drawer
    setRetryingId(logId);
    retryMutation.mutate(logId);
  };

  const getStatusBadge = (status: DeliveryLog['status']) => {
    switch (status) {
      case 'delivered':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">DELIVERED</span>;
      case 'sent':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">SENT</span>;
      case 'failed':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 border border-red-500/20 text-red-400">FAILED</span>;
      case 'scheduled':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/10 border border-violet-500/20 text-violet-400">SCHEDULED</span>;
      case 'retrying':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 border border-amber-500/20 text-amber-400 animate-pulse">RETRYING</span>;
    }
  };

  const getChannelIcon = (channel: DeliveryLog['channel']) => {
    switch (channel) {
      case 'email': return <Mail className="h-4 w-4 text-red-400" />;
      case 'telegram': return <Send className="h-4 w-4 text-cyan-400" />;
      case 'whatsapp': return <MessageSquare className="h-4 w-4 text-green-400" />;
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchSearch = log.contactName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'all' || log.status === statusFilter;
    const matchChannel = channelFilter === 'all' || log.channel === channelFilter;
    return matchSearch && matchStatus && matchChannel;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery History"
        description="Inspect delivery logs, trace API responses, and retry failed transmissions."
      />

      {/* Control bar */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 bg-slate-950/40 p-4 border border-slate-900/60 rounded-2xl">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search bar */}
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search logs by recipient name..."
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
              <option value="delivered">Delivered</option>
              <option value="scheduled">Scheduled</option>
              <option value="failed">Failed</option>
              <option value="retrying">Retrying</option>
            </select>
          </div>

          {/* Channel Filter */}
          <div className="relative">
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="bg-slate-900/50 border border-slate-850 rounded-xl py-2 px-3 text-xs sm:text-sm text-slate-350 focus:outline-none cursor-pointer"
            >
              <option value="all">All Channels</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="telegram">Telegram</option>
              <option value="email">Email</option>
            </select>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-14 bg-slate-900/60 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="py-12 bg-slate-950/10 rounded-2xl border border-dashed border-slate-900 text-center">
          <p className="text-xs sm:text-sm text-slate-500 font-semibold">No delivery logs match your filter criteria.</p>
        </div>
      ) : (
        <div className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 overflow-hidden shadow-xl">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-900 text-slate-500 font-extrabold uppercase tracking-wider text-[10px]">
                <th className="p-4">Recipient</th>
                <th className="p-4">Channel</th>
                <th className="p-4">Status</th>
                <th className="p-4">Timestamp</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => {
                const dateStr = format(new Date(log.timestamp), 'MMM d, yyyy h:mm a');
                
                return (
                  <tr
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className="border-b border-slate-900 hover:bg-slate-900/10 transition-colors cursor-pointer"
                  >
                    <td className="p-4 font-bold text-slate-200">
                      <div className="flex items-center gap-2.5">
                        <div className="h-7.5 w-7.5 rounded-lg bg-slate-900 border border-slate-850 flex items-center justify-center font-bold text-slate-400">
                          {log.contactName[0]}
                        </div>
                        {log.contactName}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="flex items-center gap-1.5 font-bold uppercase text-[10px]">
                        {getChannelIcon(log.channel)}
                        {log.channel}
                      </span>
                    </td>
                    <td className="p-4">{getStatusBadge(log.status)}</td>
                    <td className="p-4 text-slate-450 font-medium">{dateStr}</td>
                    <td className="p-4 text-right">
                      {log.status === 'failed' && (
                        <button
                          onClick={(e) => handleRetry(e, log.id)}
                          disabled={retryingId === log.id}
                          className="inline-flex items-center gap-1 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 hover:border-amber-550/30 text-amber-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                        >
                          {retryingId === log.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="h-3.5 w-3.5" />
                          )}
                          Retry
                        </button>
                      )}
                      {log.status !== 'failed' && (
                        <span className="text-xs text-slate-500 font-bold hover:text-slate-350 pr-2">Inspect</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* DETAIL LOG DRAWER OVERLAY */}
      <AnimatePresence>
        {selectedLog && (
          <div className="fixed inset-0 z-50 flex justify-end">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedLog(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative z-10 w-full max-w-lg bg-slate-950 border-l border-slate-900 p-6 flex flex-col justify-between shadow-2xl glass-card h-full"
            >
              <div className="space-y-6 flex-1 overflow-y-auto">
                {/* Header */}
                <div className="flex justify-between items-center border-b border-slate-900 pb-4">
                  <div className="flex items-center gap-2">
                    <Terminal className="h-5 w-5 text-violet-400" />
                    <h3 className="text-lg font-bold text-slate-100">Trace Logs: {selectedLog.id}</h3>
                  </div>
                  <button
                    onClick={() => setSelectedLog(null)}
                    className="text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Details list */}
                <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-slate-400">
                  <div className="bg-slate-900/30 p-3 rounded-xl border border-slate-900">
                    <span className="text-[9px] text-slate-500 block uppercase tracking-wider mb-0.5">Recipient</span>
                    <span className="text-slate-200">{selectedLog.contactName}</span>
                  </div>
                  <div className="bg-slate-900/30 p-3 rounded-xl border border-slate-900">
                    <span className="text-[9px] text-slate-500 block uppercase tracking-wider mb-0.5">Channel</span>
                    <span className="text-slate-200 uppercase">{selectedLog.channel}</span>
                  </div>
                  <div className="bg-slate-900/30 p-3 rounded-xl border border-slate-900">
                    <span className="text-[9px] text-slate-500 block uppercase tracking-wider mb-0.5">Status</span>
                    <span className="block mt-1">{getStatusBadge(selectedLog.status)}</span>
                  </div>
                  <div className="bg-slate-900/30 p-3 rounded-xl border border-slate-900">
                    <span className="text-[9px] text-slate-500 block uppercase tracking-wider mb-0.5">Timestamp</span>
                    <span className="text-slate-250">{format(new Date(selectedLog.timestamp), 'MMM d, yyyy h:mm:ss a')}</span>
                  </div>
                </div>

                {/* Request Payload / Response log terminal panel */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                    <Terminal className="h-4 w-4 text-slate-500" /> API Trace payload
                  </span>
                  
                  <div className="bg-slate-950 border border-slate-900 p-4 rounded-xl font-mono text-[10px] text-slate-350 space-y-4 shadow-inner">
                    <div>
                      <span className="text-violet-400 block">// Request Headers</span>
                      <span>POST /api/delivery/send HTTP/1.1</span><br />
                      <span>Host: api.wishflow.ai</span><br />
                      <span>Content-Type: application/json</span><br />
                      <span>Authorization: Bearer session_token_******</span>
                    </div>

                    <div>
                      <span className="text-pink-400 block">// Request Payload Body</span>
                      <span>{JSON.stringify({
                        message_id: selectedLog.messageId,
                        recipient: selectedLog.contactName,
                        channel: selectedLog.channel,
                        gateway: selectedLog.channel === 'whatsapp' ? 'twilio-whatsapp-business' : selectedLog.channel === 'telegram' ? 'telegram-core-api' : 'amazon-ses'
                      }, null, 2)}</span>
                    </div>

                    <div>
                      <span className="text-cyan-400 block">// Gateway Response</span>
                      {selectedLog.status === 'failed' ? (
                        <div className="text-red-400">
                          <span>HTTP/1.1 400 Bad Request</span><br />
                          <span>Status: FAILED</span><br />
                          <span>Error: {selectedLog.errorMessage || 'API Timeout'}</span>
                        </div>
                      ) : (
                        <div className="text-emerald-400">
                          <span>HTTP/1.1 200 OK</span><br />
                          <span>Status: DELIVERED</span><br />
                          <span>MessageId: gateway_msg_df83hd74hdb82</span><br />
                          <span>DeliveryTimeMs: 142ms</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Retry footer if failed */}
              {selectedLog.status === 'failed' && (
                <div className="border-t border-slate-900 pt-4 mt-4">
                  <button
                    onClick={(e) => handleRetry(e, selectedLog.id)}
                    disabled={retryingId === selectedLog.id}
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 text-xs font-bold text-white py-3 rounded-xl shadow cursor-pointer disabled:opacity-50"
                  >
                    {retryingId === selectedLog.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                    Retry Send Now
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
