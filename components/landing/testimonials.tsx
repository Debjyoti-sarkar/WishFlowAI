'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Star, MessageSquare } from 'lucide-react';

export const Testimonials: React.FC = () => {
  const testimonials = [
    {
      name: 'Sneha Rao',
      role: 'CEO & Founder, ScaleFlow',
      quote: "WishFlow AI has been a game-changer for my team relationships. I import clients once, set the tone to professional, and the AI drafts incredibly thoughtful emails automatically. I just click approve, and it's sent. Highly recommended!",
      avatarColor: 'from-pink-500 via-purple-500 to-indigo-500',
    },
    {
      name: 'Vikram Patel',
      role: 'VP of Product, Apex',
      quote: "Autopilot mode has saved me so many times. I used to forget family birthdays all the time because of work. Now, my sister Sneha thinks I'm the most thoughtful brother in the world because she gets sweet WhatsApp wishes right at 9:00 AM.",
      avatarColor: 'from-amber-400 via-orange-500 to-red-500',
    },
    {
      name: 'Sarah Jenkins',
      role: 'Community Manager, DevSpace',
      quote: "We manage a community of over 500 developers. Keeping track of birthdays was a manual spreadsheet nightmare. WishFlow AI connects to our Google Calendar and dispatches Telegram messages dynamically. Outstanding SaaS product!",
      avatarColor: 'from-emerald-450 via-teal-500 to-cyan-500',
    },
  ];

  const shortPhrases = [
    'No more missed birthdays!',
    'Setup was under 2 minutes.',
    'Autopilot mode is magic.',
    'Highly customized tone options.',
    'Telegram integration is seamless.',
    'Saved me hours of thinking.',
    'Truly production-quality drafts.',
    'Feels completely human.',
    'Highly recommend to busy founders.',
  ];

  return (
    <section className="relative py-28 bg-slate-900/60 border-y border-slate-800 overflow-hidden">
      {/* Background dot pattern */}
      <div className="absolute inset-0 dot-pattern opacity-30 pointer-events-none" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-violet-400">Testimonials</h2>
          <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">
            Loved by busy builders.
          </h3>
          <p className="text-slate-400 font-medium text-base sm:text-lg">
            Hear from founders, product leaders, and community leads who rely on WishFlow AI to maintain their connections.
          </p>
        </div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {testimonials.map((test, idx) => (
            <motion.div
              key={test.name}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="glass-card rounded-2xl p-6 border border-slate-900 bg-slate-950/40 flex flex-col justify-between"
            >
              <div>
                {/* Stars */}
                <div className="flex gap-1 text-amber-400 mb-5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4.5 w-4.5 fill-current" />
                  ))}
                </div>
                
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed italic mb-6">
                  "{test.quote}"
                </p>
              </div>

              {/* Profile Details */}
              <div className="flex items-center gap-3 border-t border-slate-900/60 pt-4 mt-auto">
                <div className={`h-10 w-10 rounded-full bg-gradient-to-tr ${test.avatarColor} flex items-center justify-center text-white font-extrabold text-sm shadow-md shadow-black/35`}>
                  {test.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-200">{test.name}</h4>
                  <p className="text-[10px] text-slate-500 font-semibold">{test.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Marquee Banner */}
        <div className="relative w-full overflow-hidden py-4 bg-slate-950/40 border border-slate-900 rounded-2xl shadow-inner">
          <div className="absolute top-0 bottom-0 left-0 w-24 bg-gradient-to-r from-slate-900 to-transparent z-10 pointer-events-none" />
          <div className="absolute top-0 bottom-0 right-0 w-24 bg-gradient-to-l from-slate-900 to-transparent z-10 pointer-events-none" />
          
          <div className="flex gap-8 items-center whitespace-nowrap animate-[marquee_25s_linear_infinite]">
            {/* Repeated twice for seamless scroll loop */}
            {[...shortPhrases, ...shortPhrases].map((phrase, i) => (
              <div key={i} className="flex items-center gap-2 text-xs font-bold text-slate-400">
                <MessageSquare className="h-4 w-4 text-violet-400/80" />
                <span>{phrase}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
      
      {/* Styles for marquee inside the component if needed */}
      <style jsx global>{`
        @keyframes marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          animation: marquee 25s linear infinite;
        }
      `}</style>
    </section>
  );
};
