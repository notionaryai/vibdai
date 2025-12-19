"use client"

import React, { useState, useRef, MouseEvent, useEffect } from 'react';
import { Zap, Shield, Palette, Code2, Globe, ArrowRight, Rocket } from 'lucide-react';

interface Feature {
  icon: React.ReactNode;
  title: string;
  description: string;
  hex: string; // Hex color for dynamic styling
  iconColorClass: string; // Tailwind class for text color
  bgGroupHoverClass: string; // For icon bg tint
}

const features: Feature[] = [
  {
    icon: <Zap size={24} />,
    title: "Lightning Fast",
    description: "Generate complete applications in minutes, not weeks. Our AI understands your requirements and delivers production-ready code instantly.",
    hex: "#818cf8", // Indigo 400
    iconColorClass: "text-indigo-400",
    bgGroupHoverClass: "group-hover:bg-indigo-500/10"
  },
  {
    icon: <Code2 size={24} />,
    title: "Production Ready",
    description: "Get clean, maintainable code following best practices. Built with modern frameworks like Next.js, React, and TypeScript.",
    hex: "#f472b6", // Pink 400
    iconColorClass: "text-pink-400",
    bgGroupHoverClass: "group-hover:bg-pink-500/10"
  },
  {
    icon: <Rocket size={24} />,
    title: "Deploy Instantly",
    description: "Preview your app in real-time and deploy to production with a single click. No complex setup or configuration needed.",
    hex: "#facc15", // Yellow 400
    iconColorClass: "text-yellow-400",
    bgGroupHoverClass: "group-hover:bg-yellow-500/10"
  },
  {
    icon: <Palette size={24} />,
    title: "Stunning Aesthetics",
    description: "Launch with polished, accessible UI kits that adapt to your brand identity. Dark mode and mobile responsiveness included.",
    hex: "#60a5fa", // Blue 400
    iconColorClass: "text-blue-400",
    bgGroupHoverClass: "group-hover:bg-blue-500/10"
  },
  {
    icon: <Shield size={24} />,
    title: "Enterprise Security",
    description: "Bank-grade protection with automated SSL, secure headers, and edge-based firewall rules deployed with every project.",
    hex: "#4ade80", // Green 400
    iconColorClass: "text-green-400",
    bgGroupHoverClass: "group-hover:bg-green-500/10"
  },
  {
    icon: <Globe size={24} />,
    title: "Global Scale",
    description: "Instant content delivery via a worldwide CDN, ensuring your application runs at the speed of light for users everywhere.",
    hex: "#fb923c", // Orange 400
    iconColorClass: "text-orange-400",
    bgGroupHoverClass: "group-hover:bg-orange-500/10"
  }
];

const FeatureCard: React.FC<{ feature: Feature }> = ({ feature }) => {
  const divRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setPosition({ x, y });

    // Enhanced 3D Tilt
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    const rotateX = ((y - centerY) / centerY) * -4; // Increased tilt range
    const rotateY = ((x - centerX) / centerX) * 4;

    setRotation({ x: rotateX, y: rotateY });
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setRotation({ x: 0, y: 0 });
  };

  return (
    <div
        className="perspective-1000 w-full"
        style={{ perspective: '1000px' }}
    >
        <div
        ref={divRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="relative group h-full rounded-2xl border border-white/5 bg-zinc-950/50 overflow-hidden transition-all duration-500 ease-out backdrop-blur-sm"
        style={{
            transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg) scale3d(1, 1, 1)`,
            borderColor: isHovered ? `${feature.hex}30` : 'rgba(255, 255, 255, 0.05)', // Dynamic border color
            boxShadow: isHovered ? `0 20px 40px -10px ${feature.hex}15` : 'none', // Dynamic glow
        }}
        >
        {/* Dynamic Spotlight Effect */}
        <div
            className="pointer-events-none absolute -inset-px transition duration-300 opacity-0 group-hover:opacity-100"
            style={{
                background: `radial-gradient(600px circle at ${position.x}px ${position.y}px, ${feature.hex}15, transparent 40%)`,
            }}
        />

        <div className="relative p-6 md:p-8 h-full flex flex-col z-10">
            {/* Icon Container */}
            <div className={`
                w-12 h-12 md:w-14 md:h-14 rounded-xl flex items-center justify-center mb-6 
                bg-zinc-900/80 border border-white/5 
                transition-all duration-500 
                ${feature.bgGroupHoverClass}
                group-hover:scale-110 group-hover:rotate-3 group-hover:border-white/10
                shadow-lg
            `}>
                <div className={`${feature.iconColorClass} transition-all duration-300 group-hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]`}>
                    {feature.icon}
                </div>
            </div>

            <h3 className="text-lg md:text-xl font-bold text-white mb-3 tracking-tight group-hover:text-white transition-colors">
                {feature.title}
            </h3>
            
            <p className="text-zinc-500 leading-relaxed text-sm flex-grow transition-colors group-hover:text-zinc-400">
                {feature.description}
            </p>

            {/* Micro-interaction: Hover Link */}
            <div className="mt-8 flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-500 ease-out">
                <span className={feature.iconColorClass}>Explore Feature</span>
                <ArrowRight size={14} className={feature.iconColorClass} />
            </div>
        </div>
        </div>
    </div>
  );
};

const FeatureGrid: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect(); // Animate once
        }
      },
      { threshold: 0.1 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <section className="py-20 md:py-32 relative overflow-hidden bg-black">
       {/* Ambient Backgrounds - Enhanced */}
       <div className="absolute top-0 right-0 -translate-x-1/2 translate-x-1/2 w-[400px] md:w-[800px] h-[400px] md:h-[800px] bg-amber-500/20 blur-[80px] md:blur-[120px] rounded-full pointer-events-none mix-blend-screen opacity-50"></div>
       <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/2 w-[400px] md:w-[800px] h-[400px] md:h-[800px] bg-yellow-500/20 blur-[80px] md:blur-[120px] rounded-full pointer-events-none mix-blend-screen opacity-50"></div>
       {/* Added central subtle glow */}
       <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] md:w-[500px] h-[300px] md:h-[500px] bg-orange-500/10 blur-[80px] md:blur-[100px] rounded-full pointer-events-none mix-blend-screen opacity-30"></div>

       {/* Grid Pattern Background */}
       <div className="absolute inset-0 bg-[linear-gradient(to_right,#2a2a2a_1px,transparent_1px),linear-gradient(to_bottom,#2a2a2a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-[0.05] pointer-events-none"></div>

      <div 
        ref={containerRef}
        className={`max-w-7xl mx-auto px-6 relative z-10 transition-all duration-1000 ease-out transform ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}`}
      >
        {/* Centered Heading Section */}
        <div className="mb-12 md:mb-20 max-w-3xl mx-auto text-center flex flex-col items-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-zinc-400 mb-6 hover:bg-white/10 transition-colors">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                Features
            </div>
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-4 md:mb-6 tracking-tighter">
            Build Better, Build Faster
          </h2>
          <p className="text-zinc-500 text-base md:text-lg font-body leading-relaxed max-w-2xl">
            Vibd engineers full-stack web applications with professional standards. 
            Hover over the cards to experience our adaptive micro-integrations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {features.map((feature, index) => (
                <FeatureCard key={index} feature={feature} />
            ))}
        </div>
      </div>
    </section>
  );
};

export default FeatureGrid;