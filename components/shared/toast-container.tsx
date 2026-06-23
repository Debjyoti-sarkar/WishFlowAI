'use client';

import React from 'react';
import { useUIStore } from '@/stores/ui-store';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useUIStore();

  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="h-4.5 w-4.5 text-emerald-450 shrink-0" />;
      case 'error':
        return <AlertCircle className="h-4.5 w-4.5 text-red-450 shrink-0" />;
      default:
        return <Info className="h-4.5 w-4.5 text-violet-450 shrink-0" />;
    }
  };

  const getBorderColor = (type: string) => {
    switch (type) {
      case 'success':
        return 'border-emerald-500/20 bg-emerald-500/5';
      case 'error':
        return 'border-red-500/20 bg-red-500/5';
      default:
        return 'border-violet-500/20 bg-violet-500/5';
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-55 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none select-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className={`glass-card rounded-xl border p-4 shadow-xl pointer-events-auto flex items-start gap-2.5 ${getBorderColor(
              toast.type
            )}`}
          >
            {getIcon(toast.type)}
            
            <div className="flex-1 text-xs font-semibold text-slate-200 leading-normal pr-4">
              {toast.message}
            </div>

            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-500 hover:text-slate-350 transition-colors shrink-0 mt-0.5"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
