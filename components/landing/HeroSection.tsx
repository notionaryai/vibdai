"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import { Sparkles } from "lucide-react"

export function HeroSection() {
  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden bg-background px-4 py-20">
      {/* Animated gradient orbs */}
      <motion.div
        className="absolute top-20 left-10 w-[500px] h-[500px] rounded-full opacity-15 blur-[120px]"
        style={{
          background: "linear-gradient(135deg, #F5D563 0%, #FFD700 100%)",
        }}
        animate={{
          scale: [1, 1.2, 1],
          x: [0, 50, 0],
          y: [0, 30, 0],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      <motion.div
        className="absolute bottom-20 right-10 w-[400px] h-[400px] rounded-full opacity-15 blur-[120px]"
        style={{
          background: "linear-gradient(135deg, #FFD700 0%, #F5D563 100%)",
        }}
        animate={{
          scale: [1, 1.3, 1],
          x: [0, -30, 0],
          y: [0, -50, 0],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      <div className="relative z-10 max-w-5xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-2 mb-6 rounded-full border border-border bg-background-secondary/50 backdrop-blur-sm"
        >
          <Sparkles className="w-4 h-4 text-accent-primary" />
          <span className="text-sm text-foreground-secondary">
            Transform ideas into apps with AI
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight"
        >
          Just{" "}
          <span className="bg-gradient-to-r from-[#F5D563] to-[#FFD700] bg-clip-text text-transparent">
            vibe it
          </span>
          .{" "}
          <br className="hidden md:block" />
          We&apos;ll{" "}
          <span className="bg-gradient-to-r from-[#FFD700] to-[#F5D563] bg-clip-text text-transparent">
            build it
          </span>
          .
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-lg md:text-xl text-foreground-secondary mb-10 max-w-3xl mx-auto leading-relaxed"
        >
          Turn your ideas into production-ready applications with AI-powered development.
          From concept to deployment in minutes, not months.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          <Link
            href="/signup"
            className="group relative px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 overflow-hidden"
          >
            <div className="absolute inset-0 bg-[#F5D563] opacity-100 group-hover:opacity-90 transition-opacity" />
            <div className="absolute inset-0 bg-[#F5D563] blur-xl opacity-50 group-hover:opacity-75 transition-opacity" />
            <span className="relative text-black font-bold">Start Building Free</span>
          </Link>

          <Link
            href="/login"
            className="px-8 py-4 rounded-xl font-semibold text-lg border border-border bg-background-secondary/50 backdrop-blur-sm hover:bg-background-tertiary transition-all duration-300"
          >
            Sign In
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-12 flex items-center justify-center gap-8 text-sm text-foreground-tertiary"
        >
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <span>No credit card required</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <span>Free tier available</span>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
