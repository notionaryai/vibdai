"use client"

import React, { useState } from 'react';
import AIPromptInput from './AIPromptInput';
import GeneratedPreview from './GeneratedPreview';
import { BuildState, WebsitePlan } from './types';
import { ArrowRight, Sparkles } from 'lucide-react';

const Hero: React.FC = () => {
  const [buildState, setBuildState] = useState<BuildState>(BuildState.IDLE);
  const [generatedPlan, setGeneratedPlan] = useState<WebsitePlan | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePromptSubmit = async (prompt: string) => {
    setBuildState(BuildState.THINKING);
    setErrorMsg(null);

    // Save prompt to sessionStorage so it persists after signup
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('vibd_initial_prompt', prompt);
    }

    // Redirect to signup with prompt as query parameter
    window.location.href = `/signup?prompt=${encodeURIComponent(prompt)}`;
  };

  const suggestedPrompts = [
    "Portfolio for a UX Designer",
    "SaaS Landing Page",
    "E-commerce Dashboard",
    "AI Chat Interface"
  ];

  return (
    <section className="relative pt-24 md:pt-32 pb-12 md:pb-20 min-h-screen flex flex-col items-center justify-center overflow-hidden bg-black">
      
      {/* -----------------------------------------------------------------------
          IMMERSIVE BACKGROUND
          ----------------------------------------------------------------------- */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
        
        {/* Deep Space Base */}
        <div className="absolute inset-0 bg-black"></div>

        {/* Aurora / Gradient Mesh */}
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[100vw] h-[100vh] opacity-40">
           <div className="absolute top-[20%] left-[20%] w-[300px] md:w-[600px] h-[300px] md:h-[600px] bg-yellow-900/40 rounded-full mix-blend-screen blur-[80px] md:blur-[128px] animate-blob"></div>
           <div className="absolute top-[30%] right-[20%] w-[250px] md:w-[500px] h-[250px] md:h-[500px] bg-amber-900/40 rounded-full mix-blend-screen blur-[80px] md:blur-[128px] animate-blob animation-delay-2000"></div>
           <div className="absolute bottom-[0%] left-[30%] w-[350px] md:w-[700px] h-[250px] md:h-[500px] bg-orange-900/30 rounded-full mix-blend-screen blur-[80px] md:blur-[128px] animate-blob animation-delay-4000"></div>
        </div>

        {/* The "Sunrise" Horizon Glow (Critical for the Lovable/Bolt look) */}
        <div className="absolute bottom-0 left-0 right-0 h-[800px] bg-gradient-to-t from-amber-950/50 via-transparent to-transparent opacity-60"></div>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] bg-gradient-to-t from-yellow-500/10 via-amber-500/10 to-transparent blur-[100px] rounded-full"></div>

        {/* Fade to black at the bottom to blend with next section */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent pointer-events-none"></div>

        {/* Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:4rem_4rem] md:bg-[size:6rem_6rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-[0.03]"></div>
      </div>

      <div className="container mx-auto px-4 relative z-10 flex flex-col items-center">
        
        {/* Badge */}
        <div className={`mb-6 md:mb-8 transition-all duration-500 ${buildState !== BuildState.IDLE ? 'opacity-0 translate-y-[-20px] pointer-events-none' : 'opacity-100 translate-y-0'}`}>
            <a href="#" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/10 transition-all group backdrop-blur-md">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-400">
                  <Sparkles size={12} />
                  New
                </span>
                <span className="text-sm text-zinc-300">Transform ideas into apps with AI</span>
                <ArrowRight size={12} className="text-zinc-500 group-hover:text-white transition-colors ml-1" />
            </a>
        </div>

        {/* Main Heading */}
        <div className={`text-center max-w-5xl mx-auto transition-all duration-700 px-2 ${buildState === BuildState.COMPLETE ? 'scale-95 opacity-0 h-0 overflow-hidden' : 'scale-100 opacity-100'}`}>
            <h1 className="text-4xl sm:text-6xl md:text-8xl font-bold tracking-tighter text-white mb-6 md:mb-8 leading-[1.1] md:leading-[0.95]">
                Just vibe it. <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500">
                   We'll build it.
                </span>
            </h1>
            <p className="text-base md:text-xl text-zinc-400 mb-8 md:mb-12 max-w-2xl mx-auto font-light leading-relaxed px-4">
                Turn your ideas into production-ready applications with AI-powered development. From concept to deployment in minutes, not months.
            </p>
        </div>

        {/* Input Section */}
        <div className={`w-full flex flex-col items-center transition-all duration-1000 px-2 ${buildState === BuildState.COMPLETE ? 'translate-y-[-50px]' : 'translate-y-0'}`}>
            <AIPromptInput 
                onSubmit={handlePromptSubmit} 
                isGenerating={buildState === BuildState.THINKING || buildState === BuildState.GENERATING} 
            />
            
            {/* Suggested Chips */}
            {buildState === BuildState.IDLE && (
                <div className="mt-6 md:mt-8 flex flex-wrap justify-center gap-2 md:gap-3 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-200 px-4">
                    {suggestedPrompts.map((text, i) => (
                        <button 
                            key={i}
                            onClick={() => handlePromptSubmit(text)}
                            className="px-3 py-1.5 md:px-4 md:py-2 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/20 hover:scale-105 text-xs md:text-sm text-zinc-400 hover:text-zinc-200 transition-all backdrop-blur-sm whitespace-nowrap"
                        >
                            {text}
                        </button>
                    ))}
                </div>
            )}
        </div>

        {/* Error State */}
        {buildState === BuildState.ERROR && (
            <div className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-200 text-sm flex items-center gap-3 backdrop-blur-md mx-4">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse flex-shrink-0"></div>
                {errorMsg}
            </div>
        )}

        {/* Results Section */}
        {buildState === BuildState.COMPLETE && generatedPlan && (
            <div className="w-full px-2">
                <GeneratedPreview plan={generatedPlan} />
            </div>
        )}

      </div>
    </section>
  );
};

export default Hero;