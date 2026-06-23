'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, HelpCircle } from 'lucide-react';

export const FAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqs = [
    {
      q: 'Is WishFlow AI free?',
      a: 'Yes, we offer a Free plan that allows you to manage up to 10 contacts, generate basic AI messages, and deliver them via email. If you need integrations for WhatsApp/Telegram, calendar auto-syncing, or more contacts, you can upgrade to our Pro or Team plan.',
    },
    {
      q: 'Can I connect Google Calendar?',
      a: 'Absolutely! Our Pro and Team plans support one-click connection to Google Calendar. We scan the calendar for birthday events, import the contacts dynamically, and keep the dates synced in real time, so you never have to manually enter them.',
    },
    {
      q: 'Can I edit AI-generated messages?',
      a: 'Yes. By default under our standard configurations, we generate drafts and place them under "Needs Approval" in your dashboard. You can read, fully edit, regenerate them in different tones (funny, warm, poetic), translate languages, or rewrite them before authorizing delivery.',
    },
    {
      q: 'Does it send messages automatically?',
      a: 'Yes, if you enable "Autopilot" for a contact, the AI agent will draft the message and dispatch it automatically on the birthday at your default send time (e.g. 09:00 AM) without requiring approval. If Autopilot is off, it will queue the draft and wait for your manual approval click.',
    },
    {
      q: 'Which delivery channels are supported?',
      a: 'We support email dispatch, Telegram messages (using our official WishFlow Bot or a custom bot token), and WhatsApp messaging. Fallbacks can be set so that if WhatsApp delivery fails, it retries via Telegram or Email.',
    },
    {
      q: 'Is my data secure?',
      a: 'Security is our highest priority. We store calendar event tokens using enterprise-grade encryption. We never share your contact details, and we only access calendar data specifically related to birthdays. We do not store unrelated calendar appointments.',
    },
    {
      q: 'Can I cancel anytime?',
      a: 'Yes. Our paid plans are billed on a month-to-month or yearly basis. You can cancel, upgrade, or downgrade your subscription at any time directly from the Settings billing tab without penalties.',
    },
  ];

  return (
    <section className="relative py-28 bg-slate-900/60 border-y border-slate-800 overflow-hidden">
      {/* Background dot pattern */}
      <div className="absolute inset-0 dot-pattern opacity-30 pointer-events-none" />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 relative">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-violet-400">FAQ</h2>
          <h3 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            Frequently Asked Questions
          </h3>
          <p className="text-slate-400 font-medium text-sm sm:text-base">
            Everything you need to know about setting up WishFlow AI.
          </p>
        </div>

        {/* Accordion List */}
        <div className="space-y-4 max-w-3xl mx-auto">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            
            return (
              <div
                key={idx}
                className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 overflow-hidden"
              >
                {/* Trigger button */}
                <button
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between p-5 text-left text-slate-200 hover:text-white font-bold text-sm sm:text-base transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <HelpCircle className="h-4.5 w-4.5 text-violet-400 shrink-0" />
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`h-4.5 w-4.5 text-slate-500 shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-violet-400' : ''
                    }`}
                  />
                </button>

                {/* Answer panel */}
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <div className="p-5 pt-0 text-xs sm:text-sm text-slate-400 leading-relaxed font-medium border-t border-slate-900/40">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
