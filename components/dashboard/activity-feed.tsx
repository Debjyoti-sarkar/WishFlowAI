'use client';

import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Terminal, Check, Info, AlertCircle, RefreshCw } from 'lucide-react';
import { DeliveryLog } from '@/types';

interface ActivityFeedProps {
  logs?: DeliveryLog[];
  loading?: boolean;
}

export const ActivityFeed: React.FC<ActivityFeedProps> = ({ logs = [], loading = false }) => {
  if (loading) {
    return (
      <div className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 p-5 space-y-4">
        <h4 className="text-sm font-bold text-slate-350">Recent Activity</h4>
        <div className="space-y-2 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-10 bg-slate-900/60 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const getStatusIcon = (status: DeliveryLog['status']) => {
    switch (status) {
      case 'delivered':
      case 'sent':
        return <Check className="h-3 w-3 text-emerald-400" />;
      case 'failed':
        return <AlertCircle className="h-3 w-3 text-red-400" />;
      case 'scheduled':
        return <Info className="h-3 w-3 text-violet-400" />;
      case 'retrying':
        return <RefreshCw className="h-3 w-3 text-amber-400 animate-spin" />;
    }
  };

  const getStatusColor = (status: DeliveryLog['status']) => {
    switch (status) {
      case 'delivered':
      case 'sent':
        return 'bg-emerald-500/10 border-emerald-500/20 text-emerald-450';
      case 'failed':
        return 'bg-red-500/10 border-red-500/20 text-red-450';
      case 'scheduled':
        return 'bg-violet-500/10 border-violet-500/20 text-violet-450';
      case 'retrying':
        return 'bg-amber-500/10 border-amber-500/20 text-amber-450';
    }
  };

  return (
    <div className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 p-5 space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-slate-900/40">
        <Terminal className="h-4.5 w-4.5 text-slate-500" />
        <h4 className="text-sm font-bold text-slate-200">Recent Activity</h4>
      </div>

      {logs.length === 0 ? (
        <p className="text-center text-xs text-slate-500 py-6">No recent actions.</p>
      ) : (
        <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
          {logs.slice(0, 5).map((log) => {
            const distance = formatDistanceToNow(new Date(log.timestamp), { addSuffix: true });
            
            return (
              <div key={log.id} className="flex items-start gap-3 text-xs leading-relaxed">
                {/* Status Dot Icon */}
                <div className={`h-6 w-6 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${getStatusColor(log.status)}`}>
                  {getStatusIcon(log.status)}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-slate-300 font-semibold truncate">
                    {log.status === 'delivered' || log.status === 'sent' ? (
                      <span>Message successfully sent to <strong>{log.contactName}</strong></span>
                    ) : log.status === 'failed' ? (
                      <span>Failed delivery to <strong>{log.contactName}</strong></span>
                    ) : log.status === 'retrying' ? (
                      <span>Retrying WhatsApp dispatch to <strong>{log.contactName}</strong></span>
                    ) : (
                      <span>AI birthday wish drafted for <strong>{log.contactName}</strong></span>
                    )}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    <span>{log.channel}</span>
                    <span>•</span>
                    <span className="normal-case font-medium">{distance}</span>
                  </div>
                  {log.errorMessage && (
                    <p className="mt-1 text-[10px] bg-red-500/5 border border-red-500/10 p-2 rounded-lg text-red-400 font-medium">
                      Error: {log.errorMessage}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
