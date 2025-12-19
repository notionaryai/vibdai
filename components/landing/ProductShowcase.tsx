"use client"

import { motion } from "framer-motion"
import { TrendingUp, Users, Target, ShoppingCart } from "lucide-react"

const metrics = [
  {
    icon: TrendingUp,
    label: "Revenue",
    value: "$45,231",
    change: "+20.1%",
    changeType: "positive" as const,
  },
  {
    icon: Users,
    label: "Users",
    value: "2,345",
    change: "+15.3%",
    changeType: "positive" as const,
  },
  {
    icon: Target,
    label: "Conversion",
    value: "3.2%",
    change: "+2.5%",
    changeType: "positive" as const,
  },
  {
    icon: ShoppingCart,
    label: "Sales",
    value: "184",
    change: "+12.8%",
    changeType: "positive" as const,
  },
]

const chartData = [
  { month: "Jan", value: 30 },
  { month: "Feb", value: 45 },
  { month: "Mar", value: 35 },
  { month: "Apr", value: 55 },
  { month: "May", value: 50 },
  { month: "Jun", value: 70 },
  { month: "Jul", value: 65 },
  { month: "Aug", value: 80 },
]

export function ProductShowcase() {
  return (
    <section className="relative py-24 px-4 bg-background overflow-hidden">
      {/* Background gradient orb */}
      <motion.div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full opacity-10 blur-[120px]"
        style={{
          background: "linear-gradient(135deg, #F5D563 0%, #FFD700 50%, #F5D563 100%)",
        }}
        animate={{
          scale: [1, 1.1, 1],
          rotate: [0, 90, 0],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            See It In{" "}
            <span className="bg-gradient-to-r from-[#F5D563] to-[#FFD700] bg-clip-text text-transparent">
              Action
            </span>
          </h2>
          <p className="text-lg text-foreground-secondary max-w-2xl mx-auto">
            Generate beautiful dashboards, landing pages, and full-stack applications
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="relative max-w-6xl mx-auto"
        >
          {/* Glassmorphic container with gradient border */}
          <div className="relative p-[2px] rounded-3xl bg-gradient-to-r from-[#F5D563] to-[#FFD700]">
            <div className="relative bg-background-secondary/90 backdrop-blur-xl rounded-3xl p-8">
              {/* Metrics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {metrics.map((metric, index) => {
                  const Icon = metric.icon
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, scale: 0.9 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: index * 0.1 }}
                      className="p-4 rounded-xl bg-background/50 backdrop-blur-sm border border-border"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <div className="p-2 rounded-lg bg-gradient-to-r from-[#F5D563] to-[#FFD700]">
                          <Icon className="w-4 h-4 text-white" />
                        </div>
                        <span className="text-xs text-foreground-tertiary">
                          {metric.label}
                        </span>
                      </div>
                      <div className="text-2xl font-bold text-foreground mb-1">
                        {metric.value}
                      </div>
                      <div className="text-xs text-green-500 font-medium">
                        {metric.change}
                      </div>
                    </motion.div>
                  )
                })}
              </div>

              {/* Chart */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.4 }}
                className="p-6 rounded-xl bg-background/50 backdrop-blur-sm border border-border"
              >
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-1">
                      Revenue Overview
                    </h3>
                    <p className="text-sm text-foreground-secondary">
                      Monthly revenue trends
                    </p>
                  </div>
                  <div className="px-4 py-2 rounded-lg bg-green-500/10 border border-green-500/20">
                    <span className="text-sm font-medium text-green-500">
                      +23.5% vs last month
                    </span>
                  </div>
                </div>

                {/* Simple bar chart */}
                <div className="flex items-end justify-between gap-2 h-40">
                  {chartData.map((data, index) => (
                    <motion.div
                      key={index}
                      initial={{ height: 0 }}
                      whileInView={{ height: `${data.value}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.5, delay: 0.5 + index * 0.1 }}
                      className="flex-1 flex flex-col items-center gap-2"
                    >
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-[#F5D563] to-[#FFD700] relative group cursor-pointer"
                        style={{ height: `${data.value}%` }}
                      >
                        {/* Tooltip on hover */}
                        <div className="absolute -top-12 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg bg-background border border-border opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                          <div className="text-xs font-medium text-foreground">
                            ${(data.value * 1000).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs text-foreground-tertiary">
                        {data.month}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>

          {/* Glow effect */}
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-[#F5D563] to-[#FFD700] opacity-20 blur-3xl -z-10" />
        </motion.div>
      </div>
    </section>
  )
}
