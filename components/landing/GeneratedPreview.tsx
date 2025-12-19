"use client"

import React from 'react';
import { WebsitePlan, Section } from './types';
import { Layout, Image, AlignLeft, Grid, Mail, CheckCircle2, Sparkles, Clock, Cpu } from 'lucide-react';

interface GeneratedPreviewProps {
  plan: WebsitePlan;
}

const GeneratedPreview: React.FC<GeneratedPreviewProps> = ({ plan }) => {
  
  const getIconForLayout = (layout: Section['layout']) => {
    switch (layout) {
      case 'hero': return <Layout size={18} />;
      case 'gallery': return <Image size={18} />;
      case 'text': return <AlignLeft size={18} />;
      case 'grid': return <Grid size={18} />;
      case 'contact': return <Mail size={18} />;
      default: return <Layout size={18} />;
    }
  };

  return (
    <div className="relative w-full max-w-5xl mx-auto mt-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
      
      {/* Ambient Glow behind the preview - Enhanced */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140%] h-[140%] bg-gradient-to-tr from-amber-500/20 via-yellow-500/20 to-transparent blur-[100px] rounded-full pointer-events-none -z-10 opacity-70"></div>

      <div className="flex flex-col items-center mb-12 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 text-green-400 border border-green-500/20 text-xs font-mono mb-6">
            <CheckCircle2 size={12} />
            <span>Plan Generated Successfully</span>
          </div>
          <h2 className="text-4xl font-bold text-white mb-3 tracking-tight">{plan.name}</h2>
          <p className="text-lg text-amber-400 font-medium mb-4">{plan.tagline}</p>
          <p className="text-zinc-500 max-w-2xl font-body leading-relaxed">{plan.description}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sidebar / Metadata */}
          <div className="lg:col-span-4 space-y-6">
              <div className="glass-panel p-6 rounded-2xl bg-[#0A0A0A]">
                  <h3 className="text-xs uppercase tracking-widest text-zinc-500 font-bold mb-6">Visual Identity</h3>
                  <div className="flex gap-3 mb-2">
                      {plan.colorPalette.map((color, i) => (
                          <div key={i} className="group relative">
                              <div 
                                  className="w-12 h-12 rounded-xl border border-white/10 shadow-lg cursor-pointer transform transition hover:scale-105 hover:shadow-xl" 
                                  style={{ backgroundColor: color }} 
                              />
                              <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-black border border-white/10 rounded text-[10px] font-mono text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                  {color}
                              </div>
                          </div>
                      ))}
                  </div>
              </div>

              <div className="glass-panel p-6 rounded-2xl bg-[#0A0A0A]">
                  <h3 className="text-xs uppercase tracking-widest text-zinc-500 font-bold mb-6">Project Stats</h3>
                  <div className="space-y-4">
                      <div className="flex items-center justify-between text-sm p-3 rounded-lg bg-white/5 border border-white/5">
                          <div className="flex items-center gap-2 text-zinc-400">
                            <Layout size={14} />
                            <span>Sections</span>
                          </div>
                          <span className="text-white font-mono font-semibold">{plan.sections.length}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm p-3 rounded-lg bg-white/5 border border-white/5">
                          <div className="flex items-center gap-2 text-zinc-400">
                            <Clock size={14} />
                            <span>Est. Time</span>
                          </div>
                          <span className="text-white font-mono font-semibold">~24s</span>
                      </div>
                      <div className="flex items-center justify-between text-sm p-3 rounded-lg bg-white/5 border border-white/5">
                          <div className="flex items-center gap-2 text-zinc-400">
                            <Cpu size={14} />
                            <span>Model</span>
                          </div>
                          <span className="text-amber-400 font-mono font-semibold">AI Powered</span>
                      </div>
                  </div>
              </div>
          </div>

          {/* Main Section List */}
          <div className="lg:col-span-8 space-y-4">
              <h3 className="text-xs uppercase tracking-widest text-zinc-500 font-bold mb-2 px-1">Site Architecture</h3>
              {plan.sections.map((section, index) => (
                  <div
                    key={index}
                    className="group p-5 rounded-xl border border-white/5 bg-[#0A0A0A] hover:border-amber-500/20 transition-all flex items-start gap-4 relative overflow-hidden"
                  >
                      {/* Numbering background */}
                      <span className="absolute right-4 top-4 text-6xl font-bold text-white/[0.02] -z-0 group-hover:text-white/[0.04] transition-colors pointer-events-none font-sans">
                        {index + 1}
                      </span>

                      <div className="p-3 rounded-lg bg-zinc-900 border border-white/5 text-amber-400 relative z-10">
                          {getIconForLayout(section.layout)}
                      </div>
                      <div className="relative z-10 flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <h4 className="text-white font-semibold text-lg tracking-tight">{section.title}</h4>
                            <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-mono bg-white/5 px-2 py-1 rounded border border-white/5">{section.layout}</span>
                          </div>
                          <p className="text-sm text-zinc-400 font-body leading-relaxed">{section.description}</p>
                      </div>
                  </div>
              ))}
              
              <button className="w-full py-4 mt-6 rounded-xl bg-white text-black font-bold hover:bg-zinc-200 transition-all shadow-[0_0_25px_rgba(255,255,255,0.1)] hover:shadow-[0_0_35px_rgba(255,255,255,0.2)] transform hover:-translate-y-0.5">
                  Generate Project Files
              </button>
          </div>
      </div>
    </div>
  );
};

export default GeneratedPreview;