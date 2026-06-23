import React from 'react';
import { Navbar } from '@/components/landing/navbar';
import { Footer } from '@/components/landing/footer';

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex flex-col min-h-screen bg-[#070B18] text-white">
      {/* Sticky Header Navbar */}
      <Navbar />
      
      {/* Page Body */}
      <main className="flex-grow">
        {children}
      </main>
      
      {/* Footer Details */}
      <Footer />
    </div>
  );
}
