'use client';

import React from 'react';
import { Hero } from '@/components/landing/hero';
import { TrustedBy } from '@/components/landing/trusted-by';
import { Features } from '@/components/landing/features';
import { HowItWorks } from '@/components/landing/how-it-works';
import { AIWorkflow } from '@/components/landing/ai-workflow';
import { DashboardPreview } from '@/components/landing/dashboard-preview';
import { Integrations } from '@/components/landing/integrations';
import { Testimonials } from '@/components/landing/testimonials';
import { Pricing } from '@/components/landing/pricing';
import { FAQ } from '@/components/landing/faq';
import { CTA } from '@/components/landing/cta';

export default function MarketingPage() {
  return (
    <div className="relative">
      {/* 1. Hero Section */}
      <Hero />
      
      {/* 2. Social Proof / Metrics */}
      <TrustedBy />
      
      {/* 3. Product Browser Mockup Preview */}
      <DashboardPreview />
      
      {/* 4. Core Features grid */}
      <Features />
      
      {/* 5. How It Works 4-step Timeline */}
      <HowItWorks />
      
      {/* 6. AI Agent Workflow node diagram */}
      <AIWorkflow />
      
      {/* 7. Integrations Grid */}
      <Integrations />
      
      {/* 8. Testimonials & scrolling phrases */}
      <Testimonials />
      
      {/* 9. Pricing Tiers */}
      <Pricing />
      
      {/* 10. Frequently Asked Accordion */}
      <FAQ />
      
      {/* 11. Final CTA wrapper */}
      <CTA />
    </div>
  );
}
