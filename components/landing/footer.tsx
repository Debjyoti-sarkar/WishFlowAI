import React from 'react';
import { Logo } from '@/components/shared/logo';
import { Mail, Shield, BookOpen, Send, Globe } from 'lucide-react';

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  const links = {
    product: [
      { name: 'Features', href: '#features' },
      { name: 'How it works', href: '#how-it-works' },
      { name: 'Integrations', href: '#integrations' },
      { name: 'Pricing', href: '#pricing' },
    ],
    company: [
      { name: 'About', href: '#' },
      { name: 'Blog', href: '#' },
      { name: 'Careers', href: '#' },
      { name: 'Contact', href: '#' },
    ],
    legal: [
      { name: 'Privacy Policy', href: '#' },
      { name: 'Terms of Service', href: '#' },
      { name: 'Data Security', href: '#' },
      { name: 'GDPR Sync', href: '#' },
    ],
  };

  return (
    <footer className="relative bg-[#070B18] border-t border-slate-900 pt-20 pb-10 overflow-hidden">
      {/* Background patterns */}
      <div className="absolute inset-0 dot-pattern opacity-10 pointer-events-none" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-16 border-b border-slate-900">
          
          {/* Logo column */}
          <div className="md:col-span-5 space-y-5">
            <Logo />
            <p className="text-xs sm:text-sm text-slate-450 leading-relaxed max-w-xs font-semibold">
              WishFlow AI is a containerized agentic birthday automation platform. Let AI make every birthday personal.
            </p>
            {/* Social paths */}
            <div className="flex gap-4 text-slate-500">
              <a href="#" className="hover:text-slate-300 transition-colors"><Send className="h-4.5 w-4.5" /></a>
              <a href="#" className="hover:text-slate-300 transition-colors"><Mail className="h-4.5 w-4.5" /></a>
              <a href="#" className="hover:text-slate-300 transition-colors"><Shield className="h-4.5 w-4.5" /></a>
              <a href="#" className="hover:text-slate-300 transition-colors"><Globe className="h-4.5 w-4.5" /></a>
            </div>
          </div>

          {/* Links columns */}
          <div className="md:col-span-2 md:col-start-7 space-y-4">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-widest">Product</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              {links.product.map((item) => (
                <li key={item.name}>
                  <a href={item.href} className="text-slate-450 hover:text-slate-250 font-semibold transition-colors duration-200">
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2 space-y-4">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-widest">Company</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              {links.company.map((item) => (
                <li key={item.name}>
                  <a href={item.href} className="text-slate-450 hover:text-slate-250 font-semibold transition-colors duration-200">
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2 space-y-4">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-widest">Legal</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              {links.legal.map((item) => (
                <li key={item.name}>
                  <a href={item.href} className="text-slate-450 hover:text-slate-250 font-semibold transition-colors duration-200">
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-semibold text-slate-500">
          <span>&copy; {currentYear} WishFlow AI. All rights reserved.</span>
          <div className="flex gap-4">
            <a href="#" className="hover:text-slate-400">Security</a>
            <a href="#" className="hover:text-slate-400">Privacy Policy</a>
            <a href="#" className="hover:text-slate-400">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
