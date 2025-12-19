"use client"

import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

const Header: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Handle scroll effect for header background
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Lock body scroll when menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isMobileMenuOpen]);

  return (
    <header 
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
            scrolled ? 'bg-black/80 backdrop-blur-md border-b border-white/5' : 'bg-transparent'
        }`}
    >
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="relative z-50 hover:opacity-80 transition-opacity flex items-center gap-2">
          <Image
            src="/vibd-logo-white.png"
            alt="VIBD AI"
            width={40}
            height={40}
            className="h-10 w-auto"
          />
          <span className="text-xl font-bold text-white">VIBD</span>
        </Link>

        {/* Desktop Nav - Floating Pill */}
        <nav className="hidden md:flex items-center gap-1 p-1 rounded-full border border-white/5 bg-black/20 backdrop-blur-xl shadow-lg">
          {['Product', 'Pricing', 'Enterprise'].map((item) => (
             <a key={item} href="#" className="px-4 py-2 rounded-full text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/5 transition-all">
                {item}
             </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="hidden md:flex items-center gap-4">
          <Link href="/login" className="text-zinc-400 hover:text-white text-sm font-medium transition-colors px-2">
            Log in
          </Link>
          <Link href="/signup" className="group relative inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-black transition-all duration-200 bg-white rounded-full hover:bg-zinc-100 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zinc-900 focus:ring-offset-black">
             Start Building
          </Link>
        </div>

        {/* Mobile Menu Toggle */}
        <button 
            className="md:hidden text-zinc-400 hover:text-white p-2 relative z-50 transition-colors"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {/* Mobile Menu Overlay */}
        <div 
            className={`fixed inset-0 bg-black z-40 flex flex-col justify-center items-center transition-all duration-300 md:hidden ${
                isMobileMenuOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
            }`}
        >
            <div className="absolute inset-0 bg-gradient-to-b from-amber-900/20 to-black pointer-events-none"></div>
            <div className="flex flex-col items-center gap-8 relative z-10 p-6 w-full max-w-sm">
                {['Product', 'Pricing', 'Enterprise'].map((item, index) => (
                    <a 
                        key={item} 
                        href="#" 
                        className={`text-2xl font-medium text-zinc-300 hover:text-white transition-all duration-300 transform ${
                            isMobileMenuOpen ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
                        }`}
                        style={{ transitionDelay: `${index * 100}ms` }}
                        onClick={() => setIsMobileMenuOpen(false)}
                    >
                        {item}
                    </a>
                ))}
                
                <div className="w-12 h-px bg-white/10 my-2"></div>

                <Link
                    href="/login"
                    className={`text-xl text-zinc-400 hover:text-white font-medium transition-all duration-300 ${
                        isMobileMenuOpen ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
                    }`}
                    style={{ transitionDelay: '300ms' }}
                    onClick={() => setIsMobileMenuOpen(false)}
                >
                    Log in
                </Link>

                <Link
                    href="/signup"
                    className={`w-full px-8 py-4 text-lg font-bold text-black bg-white rounded-full hover:bg-zinc-200 transition-all duration-300 text-center ${
                        isMobileMenuOpen ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
                    }`}
                    style={{ transitionDelay: '400ms' }}
                    onClick={() => setIsMobileMenuOpen(false)}
                >
                    Start Building
                </Link>
            </div>
        </div>
      </div>
    </header>
  );
};

export default Header;