"use client"

import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

const CallToAction: React.FC = () => {
  return (
    <section className="py-16 md:py-32 relative overflow-hidden">
      {/* Background Gradients - Enhanced */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] md:w-[800px] h-[400px] md:h-[800px] bg-gradient-to-r from-yellow-600/30 via-amber-600/30 to-orange-600/30 blur-[80px] md:blur-[120px] opacity-70 rounded-full mix-blend-screen"></div>
          <div className="absolute top-0 right-0 w-[300px] md:w-[500px] h-[300px] md:h-[500px] bg-orange-600/20 blur-[80px] md:blur-[120px] rounded-full mix-blend-screen opacity-60"></div>
          <div className="absolute bottom-0 left-0 w-[300px] md:w-[500px] h-[300px] md:h-[500px] bg-amber-600/20 blur-[80px] md:blur-[120px] rounded-full mix-blend-screen opacity-60"></div>
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-[#020202] via-transparent to-[#020202] z-0"></div>
      
      <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
        <h2 className="text-4xl md:text-7xl font-bold text-white mb-6 md:mb-8 tracking-tighter">
            Ready to ship your <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-400">dream project?</span>
        </h2>
        <p className="text-lg md:text-xl text-zinc-400 mb-8 md:mb-10 max-w-2xl mx-auto font-light">
            Join 10,000+ developers using Vibd to generate production-ready websites 10x faster.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signup" className="w-full sm:w-auto px-8 py-4 rounded-full bg-white text-black font-bold text-lg hover:bg-zinc-200 transition-all hover:scale-105 active:scale-95 shadow-[0_0_40px_rgba(255,255,255,0.3)] text-center">
                Start Building Now
            </Link>
            <a href="https://docs.vibd.ai" target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto px-8 py-4 rounded-full bg-transparent border border-white/10 text-white font-medium hover:bg-white/5 transition-all flex items-center justify-center gap-2 group">
                View Documentation
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </a>
        </div>
      </div>
    </section>
  );
};

export default CallToAction;