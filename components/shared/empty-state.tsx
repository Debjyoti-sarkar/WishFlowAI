import React from 'react';
import * as Icons from 'lucide-react';

interface EmptyStateProps {
  iconName: keyof typeof Icons;
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  iconName,
  title,
  description,
  actionText,
  onAction,
}) => {
  const IconComponent = Icons[iconName] as React.ComponentType<{ className?: string }>;

  return (
    <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800/80 bg-slate-900/10 p-8 text-center glass-card">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 border border-slate-800/60 text-slate-400 shadow-md shadow-violet-500/5">
        {IconComponent ? (
          <IconComponent className="h-6 w-6 text-violet-400/80" />
        ) : (
          <Icons.Inbox className="h-6 w-6 text-violet-400/80" />
        )}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-slate-100 tracking-tight">{title}</h3>
      <p className="mt-2 mx-auto max-w-sm text-sm text-slate-400 leading-relaxed">{description}</p>
      {actionText && onAction && (
        <button
          onClick={onAction}
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 focus:outline-none transition-all duration-350 active:scale-98"
        >
          {actionText}
        </button>
      )}
    </div>
  );
};
