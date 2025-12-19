"use client"

import React from 'react';
import { ExternalLink, ArrowUpRight } from 'lucide-react';

const projects = [
  {
    title: "Lumina SaaS",
    category: "Fintech Dashboard",
    image: "https://picsum.photos/seed/lumina/600/400",
    colSpan: "md:col-span-2",
    rowSpan: "md:row-span-2"
  },
  {
    title: "Mono Portfolio",
    category: "Creative Agency",
    image: "https://picsum.photos/seed/mono/600/300",
    colSpan: "md:col-span-1",
    rowSpan: "md:row-span-1"
  },
  {
    title: "Elevate",
    category: "E-commerce Store",
    image: "https://picsum.photos/seed/elevate/600/300",
    colSpan: "md:col-span-1",
    rowSpan: "md:row-span-1"
  },
  {
    title: "Nexus Blog",
    category: "Content Platform",
    image: "https://picsum.photos/seed/nexus/600/300",
    colSpan: "md:col-span-1",
    rowSpan: "md:row-span-1"
  },
  {
    title: "Stark AI",
    category: "Landing Page",
    image: "https://picsum.photos/seed/stark/600/300",
    colSpan: "md:col-span-1",
    rowSpan: "md:row-span-1"
  }
];

const Showcase: React.FC = () => {
  return (
    <section className="py-24 bg-background relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div className="max-w-2xl">
                <h2 className="text-3xl md:text-5xl font-bold text-white mb-6 tracking-tight">
                    Built with Vibd.
                </h2>
                <p className="text-zinc-400 text-lg font-body leading-relaxed">
                    From high-converting landing pages to complex dashboards. 
                    See what our users are generating in seconds.
                </p>
            </div>
            <button className="flex items-center gap-2 text-white hover:text-amber-400 transition-colors font-medium group">
                View all examples
                <ArrowUpRight size={18} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 auto-rows-[240px]">
            {projects.map((project, index) => (
                <div 
                    key={index} 
                    className={`relative group rounded-2xl overflow-hidden border border-white/5 bg-zinc-900 ${project.colSpan} ${project.rowSpan}`}
                >
                    <img 
                        src={project.image} 
                        alt={project.title} 
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-60 group-hover:opacity-40"
                    />
                    
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-90"></div>
                    
                    <div className="absolute bottom-0 left-0 p-6 w-full transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                        <div className="flex justify-between items-end">
                            <div>
                                <p className="text-amber-400 text-xs font-bold uppercase tracking-widest mb-2">{project.category}</p>
                                <h3 className="text-2xl font-bold text-white">{project.title}</h3>
                            </div>
                            <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-white hover:text-black cursor-pointer">
                                <ExternalLink size={18} />
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
      </div>
    </section>
  );
};

export default Showcase;