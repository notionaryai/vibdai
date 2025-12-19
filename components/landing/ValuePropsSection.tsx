"use client"

import { motion } from "framer-motion"
import { Zap, Code2, Rocket } from "lucide-react"

const valueProps = [
  {
    icon: Zap,
    title: "Lightning Fast",
    description: "Generate complete applications in minutes, not weeks. Our AI understands your requirements and delivers production-ready code instantly.",
    gradient: "from-[#F5D563] to-[#FFD700]",
  },
  {
    icon: Code2,
    title: "Production Ready",
    description: "Get clean, maintainable code following best practices. Built with modern frameworks like Next.js, React, and TypeScript.",
    gradient: "from-[#FFD700] to-[#F5D563]",
  },
  {
    icon: Rocket,
    title: "Deploy Instantly",
    description: "Preview your app in real-time and deploy to production with a single click. No complex setup or configuration needed.",
    gradient: "from-[#F5D563] to-[#FFD700]",
  },
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2,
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

export function ValuePropsSection() {
  return (
    <section className="relative py-24 px-4 bg-background overflow-hidden">
      {/* Subtle background gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background-secondary/30 to-background pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Build Better,{" "}
            <span className="bg-gradient-to-r from-[#F5D563] to-[#FFD700] bg-clip-text text-transparent">
              Build Faster
            </span>
          </h2>
          <p className="text-lg text-foreground-secondary max-w-2xl mx-auto">
            Everything you need to turn your ideas into reality
          </p>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {valueProps.map((prop, index) => {
            const Icon = prop.icon
            return (
              <motion.div
                key={index}
                variants={itemVariants}
                whileHover={{ y: -8, transition: { duration: 0.2 } }}
                className="group relative"
              >
                {/* Card background with glassmorphism */}
                <div className="relative h-full p-8 rounded-2xl bg-background-secondary/50 backdrop-blur-xl border border-border hover:border-foreground-tertiary transition-all duration-300">
                  {/* Gradient glow on hover */}
                  <div className={`absolute inset-0 rounded-2xl bg-gradient-to-r ${prop.gradient} opacity-0 group-hover:opacity-10 blur-xl transition-opacity duration-300`} />

                  {/* Icon */}
                  <div className={`relative w-14 h-14 mb-6 rounded-xl bg-gradient-to-r ${prop.gradient} p-[2px]`}>
                    <div className="w-full h-full rounded-xl bg-background flex items-center justify-center">
                      <Icon className={`w-7 h-7 bg-gradient-to-r ${prop.gradient} bg-clip-text text-transparent`} />
                    </div>
                  </div>

                  {/* Content */}
                  <h3 className="text-2xl font-bold mb-3 text-foreground">
                    {prop.title}
                  </h3>
                  <p className="text-foreground-secondary leading-relaxed">
                    {prop.description}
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
