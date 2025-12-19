"use client"

import { motion } from "framer-motion"
import {
  Sparkles,
  Code2,
  Database,
  Palette,
  Shield,
  Zap,
  GitBranch,
  Cloud,
} from "lucide-react"

const features = [
  {
    icon: Sparkles,
    title: "AI-Powered Generation",
    description: "Advanced AI that understands context and generates production-ready code",
  },
  {
    icon: Code2,
    title: "Modern Tech Stack",
    description: "Next.js, React, TypeScript, and Tailwind CSS by default",
  },
  {
    icon: Database,
    title: "Backend Included",
    description: "Automatic database schema, APIs, and authentication setup",
  },
  {
    icon: Palette,
    title: "Beautiful UI",
    description: "Responsive, accessible designs that look great out of the box",
  },
  {
    icon: Shield,
    title: "Secure by Default",
    description: "Built-in security best practices and data protection",
  },
  {
    icon: Zap,
    title: "Real-time Preview",
    description: "See your app come to life as the AI generates code",
  },
  {
    icon: GitBranch,
    title: "Git Integration",
    description: "Export directly to GitHub with full version control",
  },
  {
    icon: Cloud,
    title: "One-Click Deploy",
    description: "Deploy to production instantly with Vercel integration",
  },
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
    },
  },
}

export function FeaturesSection() {
  return (
    <section className="relative py-24 px-4 bg-background-secondary/30 overflow-hidden">
      <div className="relative z-10 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Everything You Need to{" "}
            <span className="bg-gradient-to-r from-[#F5D563] to-[#FFD700] bg-clip-text text-transparent">
              Ship Fast
            </span>
          </h2>
          <p className="text-lg text-foreground-secondary max-w-2xl mx-auto">
            A complete toolkit for building modern web applications
          </p>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={index}
                variants={itemVariants}
                whileHover={{ scale: 1.05, transition: { duration: 0.2 } }}
                className="group relative"
              >
                <div className="relative h-full p-6 rounded-xl bg-background/50 backdrop-blur-sm border border-border hover:border-foreground-tertiary transition-all duration-300">
                  {/* Icon */}
                  <div className="w-12 h-12 mb-4 rounded-lg bg-gradient-to-r from-[#F5D563] to-[#FFD700] p-[2px]">
                    <div className="w-full h-full rounded-lg bg-background flex items-center justify-center">
                      <Icon className="w-6 h-6 text-foreground" />
                    </div>
                  </div>

                  {/* Content */}
                  <h3 className="text-lg font-semibold mb-2 text-foreground">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-foreground-secondary leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
