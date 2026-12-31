'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export const Pricing: React.FC = () => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  const plans = [
    {
      name: 'Free',
      desc: 'Ideal for testing out the platform or managing a tiny group.',
      price: { monthly: 0, yearly: 0 },
      features: [
        'Up to 10 contacts',
        'Email delivery only',
        'Basic AI drafted messages',
        'Standard delivery logs',
      ],
      popular: false,
      buttonText: 'Get Started',
      href: '/signup?plan=free',
    },
    {
      name: 'Pro',
      desc: 'Perfect for busy professionals, founders, and families.',
      price: { monthly: 9, yearly: 7 },
      features: [
        'Unlimited contacts',
        'Google Calendar sync',
        'WhatsApp and Telegram delivery',
        'Approval & custom edit workflows',
        'Default tone & language selection',
        'Priority customer support',
      ],
      popular: true,
      buttonText: 'Start 7-day free trial',
      href: '/signup?plan=pro',
    },
    {
      name: 'Team',
      desc: 'For organizations, networks, and shared agency accounts.',
      price: { monthly: 29, yearly: 24 },
      features: [
        'Everything in Pro tier',
        'Shared group workspaces',
        'Multi-user team approvals',
        'Advanced delivery analytics dashboard',
        'Developer API endpoint access',
        'Granular admin controls',
      ],
      popular: false,
      buttonText: 'Connect Sales',
      href: '/signup?plan=team',
    },
  ];

  return (
    <section id="pricing" className="relative py-28 bg-bg-deep">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-violet-400">Pricing Plans</h2>
          <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">
            Flexible plans for staying in touch.
          </h3>
          <p className="text-slate-400 font-medium text-base sm:text-lg">
            Choose the package that fits your contacts list. Save up to 22% with annual billing.
          </p>
        </div>

        {/* Toggle */}
        <div className="flex justify-center items-center gap-3 mb-16 select-none">
          <span className={`text-xs font-bold ${billingCycle === 'monthly' ? 'text-slate-100' : 'text-slate-500'}`}>Monthly</span>
          <button
            onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
            className="w-12 h-6.5 rounded-full bg-slate-900 border border-slate-800 p-1 flex items-center relative cursor-pointer"
          >
            <motion.div
              layout
              className="h-4.5 w-4.5 rounded-full bg-violet-550 shadow-md shadow-violet-500/20"
              animate={{ x: billingCycle === 'yearly' ? 22 : 0 }}
            />
          </button>
          <div className="flex items-center gap-1.5">
            <span className={`text-xs font-bold ${billingCycle === 'yearly' ? 'text-slate-100' : 'text-slate-500'}`}>Yearly</span>
            <span className="text-[9px] font-extrabold text-pink-400 bg-pink-500/10 border border-pink-500/20 px-2 py-0.5 rounded-full">
              Save 22%
            </span>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch max-w-6xl mx-auto">
          {plans.map((plan) => {
            const displayPrice = billingCycle === 'yearly' ? plan.price.yearly : plan.price.monthly;
            
            return (
              <div
                key={plan.name}
                className={`glass-card rounded-3xl p-7 border flex flex-col justify-between relative overflow-hidden bg-slate-950/40 ${
                  plan.popular
                    ? 'border-violet-550/40 ring-1 ring-violet-500/20 shadow-xl shadow-violet-550/5'
                    : 'border-slate-900'
                }`}
              >
                {/* Popular Badge */}
                {plan.popular && (
                  <div className="absolute top-4 right-4">
                    <span className="text-[9px] font-extrabold bg-violet-650 text-white px-2.5 py-1 rounded-full uppercase tracking-wider shadow-md">
                      Most Popular
                    </span>
                  </div>
                )}

                {/* Plan Metadata */}
                <div>
                  <h4 className="text-lg font-bold text-slate-100 mb-2">{plan.name}</h4>
                  <p className="text-xs text-slate-500 leading-relaxed font-semibold mb-6">{plan.desc}</p>
                  
                  {/* Price */}
                  <div className="flex items-baseline gap-1 mb-8">
                    <span className="text-4xl font-extrabold text-slate-100 tracking-tight">${displayPrice}</span>
                    <span className="text-xs font-bold text-slate-500 uppercase">/ month</span>
                    {billingCycle === 'yearly' && plan.price.yearly > 0 && (
                      <span className="text-[9px] font-bold text-slate-500 ml-2 block italic">
                        Billed annually (${displayPrice * 12}/yr)
                      </span>
                    )}
                  </div>

                  <hr className="border-slate-900/80 mb-6" />

                  {/* Features list */}
                  <ul className="space-y-4 mb-8">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-400 font-medium">
                        <Check className="h-4.5 w-4.5 text-violet-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA Button */}
                <Link
                  href={plan.href}
                  className={`w-full inline-flex items-center justify-center gap-1.5 rounded-2xl py-3 px-4 text-xs sm:text-sm font-bold shadow-md transition-all duration-200 active:scale-98 ${
                    plan.popular
                      ? 'bg-gradient-to-r from-violet-650 to-indigo-650 text-white hover:from-violet-550 hover:to-indigo-550 hover:shadow-violet-600/25'
                      : 'bg-slate-900 hover:bg-slate-850 text-slate-200 border border-slate-850'
                  }`}
                >
                  {plan.buttonText}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
