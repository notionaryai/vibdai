"use client"

import React, { useState } from 'react';
import { Send } from 'lucide-react';
import Link from 'next/link';

const Footer: React.FC = () => {
  return (
    <footer className="border-t border-white/5 pt-24 pb-12 bg-[#020202]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 mb-16">
            
            {/* Brand Column */}
            <div className="md:col-span-4">
                <div className="flex items-center gap-2 mb-6">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                         <div className="w-3 h-3 bg-amber-500 rounded-full shadow-[0_0_10px_rgba(251,191,36,0.5)]"></div>
                    </div>
                    <span className="font-bold text-xl text-white">Vibd</span>
                </div>
                <p className="text-zinc-400 leading-relaxed mb-8 pr-8">
                    The next-generation AI website builder.
                    Generate semantic, production-ready code in seconds.
                </p>
                <div className="flex gap-4">
                    {/* Social Placeholders */}
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 cursor-pointer transition-colors"></div>
                    ))}
                </div>
            </div>

            {/* Links Columns */}
            <div className="md:col-span-2">
                <h4 className="text-white font-bold mb-6">Product</h4>
                <ul className="space-y-4 text-sm text-zinc-400">
                    <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
                    <li><Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link></li>
                    <li><a href="https://docs.vibd.ai/changelog" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">Changelog</a></li>
                </ul>
            </div>

            <div className="md:col-span-2">
                <h4 className="text-white font-bold mb-6">Company</h4>
                <ul className="space-y-4 text-sm text-zinc-400">
                    <li><a href="https://vibd.ai/about" className="hover:text-white transition-colors">About</a></li>
                    <li><a href="https://blog.vibd.ai" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">Blog</a></li>
                    <li><a href="https://vibd.ai/careers" className="hover:text-white transition-colors">Careers</a></li>
                    <li><a href="mailto:hello@vibd.ai" className="hover:text-white transition-colors">Contact</a></li>
                </ul>
            </div>

            {/* Newsletter Column */}
            <div className="md:col-span-4">
                <h4 className="text-white font-bold mb-6">Stay updated</h4>
                <p className="text-zinc-400 text-sm mb-4">
                    Subscribe to our newsletter for the latest AI features and guides.
                </p>
                <div className="flex gap-2">
                    <input 
                        type="email" 
                        placeholder="Enter your email" 
                        className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500 transition-colors"
                    />
                    <button className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-500 transition-colors">
                        <Send size={16} />
                    </button>
                </div>
            </div>
        </div>

        <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-zinc-600">
            <p>&copy; {new Date().getFullYear()} Vibd AI Inc. All rights reserved.</p>
            <div className="flex gap-6">
                <a href="https://vibd.ai/privacy" className="hover:text-zinc-400 transition-colors">Privacy Policy</a>
                <a href="https://vibd.ai/terms" className="hover:text-zinc-400 transition-colors">Terms of Service</a>
                <a href="https://vibd.ai/cookies" className="hover:text-zinc-400 transition-colors">Cookie Policy</a>
            </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;