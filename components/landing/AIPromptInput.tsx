"use client"

import React, { useState, KeyboardEvent } from 'react';
import { Loader2, Paperclip, Image as ImageIcon, ArrowUp } from 'lucide-react';

interface AIPromptInputProps {
  onSubmit: (prompt: string) => void;
  isGenerating: boolean;
}

const AIPromptInput: React.FC<AIPromptInputProps> = ({ onSubmit, isGenerating }) => {
  const [prompt, setPrompt] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (prompt.trim()) {
        onSubmit(prompt);
      }
    }
  };

  const handleSubmit = () => {
    if (prompt.trim()) {
      onSubmit(prompt);
    }
  };

  return (
    <div className="relative w-full max-w-3xl mx-auto group">
        {/* Glow Effect behind input */}
        <div className={`absolute -inset-1 bg-gradient-to-r from-yellow-500 via-amber-500 to-orange-500 rounded-2xl opacity-20 blur-xl transition-opacity duration-500 ${isFocused ? 'opacity-40' : 'opacity-20'}`}></div>

        <div
            className={`
                relative flex flex-col bg-[#0A0A0A]/80 backdrop-blur-xl rounded-2xl border transition-all duration-300 overflow-hidden
                ${isFocused ? 'border-white/20 ring-1 ring-white/10 shadow-2xl shadow-amber-500/10' : 'border-white/10 shadow-xl'}
            `}
        >
            <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                disabled={isGenerating}
                placeholder="Ask Vibd to create a..."
                className="w-full bg-transparent text-lg text-white placeholder-zinc-500 p-6 min-h-[120px] outline-none resize-none font-light leading-relaxed tracking-wide"
            />
            
            <div className="flex justify-between items-center px-4 pb-4 pt-2 bg-gradient-to-b from-transparent to-black/20">
                <div className="flex gap-1">
                     <button className="p-2.5 rounded-xl text-zinc-500 hover:text-white hover:bg-white/10 transition-all" title="Attach file">
                        <Paperclip size={18} />
                     </button>
                     <button className="p-2.5 rounded-xl text-zinc-500 hover:text-white hover:bg-white/10 transition-all" title="Add image">
                        <ImageIcon size={18} />
                     </button>
                     <button className="flex items-center gap-2 px-3 py-2 rounded-xl text-zinc-500 hover:text-white hover:bg-white/10 transition-all text-xs font-medium ml-2">
                        <span>Theme</span>
                     </button>
                </div>

                <button
                    onClick={handleSubmit}
                    disabled={!prompt.trim() || isGenerating}
                    className={`
                        flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200
                        ${prompt.trim() && !isGenerating 
                            ? 'bg-white text-black hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.3)]' 
                            : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'}
                    `}
                >
                    {isGenerating ? (
                        <Loader2 size={18} className="animate-spin" />
                    ) : (
                        <ArrowUp size={20} strokeWidth={2.5} />
                    )}
                </button>
            </div>
        </div>
    </div>
  );
};

export default AIPromptInput;