import React from 'react';
import Link from 'next/link';

interface LogoProps {
  className?: string;
  iconOnly?: boolean;
  href?: string;
}

export const Logo: React.FC<LogoProps> = ({ className = '', iconOnly = false, href = '/' }) => {
  const content = (
    <div className={`flex items-center gap-2.5 font-bold tracking-tight select-none cursor-pointer ${className}`}>
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 border border-slate-800 shadow-md shadow-violet-500/10 overflow-hidden">
        {/* Glow effect inside logo */}
        <div className="absolute inset-0 bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-500 opacity-80" />
        
        {/* Sparkly design element */}
        <svg 
          className="relative h-5 w-5 text-white" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round" 
          strokeLinejoin="round"
        >
          {/* Gift box main body */}
          <rect x="3" y="11" width="18" height="10" rx="2" />
          {/* Vertical ribbon */}
          <path d="M12 11v10" />
          {/* Bow loop ribbon (left and right bows) */}
          <path d="M12 11c-2.5-2.5-4-5-4-6.5a2.5 2.5 0 0 1 5 0c0 1.5-1 4-1 6.5z" />
          <path d="M12 11c2.5-2.5 4-5 4-6.5a2.5 2.5 0 0 0-5 0c0 1.5 1 4 1 6.5z" />
          {/* Small Sparkles representing AI wishes */}
          <path d="m19 4 .5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5z" fill="currentColor" strokeWidth="0" />
          <path d="m4 18 .4.8.8.4-.8.4-.4.8-.4-.8-.8-.4.8-.4z" fill="currentColor" strokeWidth="0" />
        </svg>
      </div>
      
      {!iconOnly && (
        <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-slate-50 via-slate-100 to-slate-200 bg-clip-text text-transparent">
          WishFlow<span className="bg-gradient-to-r from-violet-400 to-pink-500 bg-clip-text text-transparent ml-0.5">AI</span>
        </span>
      )}
    </div>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
};
