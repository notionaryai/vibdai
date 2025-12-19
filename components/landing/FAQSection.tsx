"use client"

import { motion } from "framer-motion"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

const faqs = [
  {
    question: "What is VIBD AI?",
    answer:
      "VIBD AI is an AI-powered platform that transforms your natural language prompts into production-ready applications. Simply describe what you want to build, and our AI generates complete code with modern frameworks like Next.js, React, and TypeScript.",
  },
  {
    question: "How does the AI generation work?",
    answer:
      "Our AI uses advanced language models to understand your requirements and generate clean, maintainable code. It follows best practices, includes proper error handling, and creates both frontend and backend components. You can preview the app in real-time and make adjustments through natural language.",
  },
  {
    question: "What kind of applications can I build?",
    answer:
      "You can build a wide variety of applications including landing pages, dashboards, SaaS products, e-commerce sites, AI tools, and full-stack web applications. Our AI is trained on modern web development patterns and can handle complex requirements.",
  },
  {
    question: "Do I need coding experience?",
    answer:
      "No coding experience is required to get started! Simply describe your idea in plain English. However, if you are a developer, you can also review and customize the generated code to match your specific requirements.",
  },
  {
    question: "What technologies does VIBD use?",
    answer:
      "We generate applications using modern, industry-standard technologies including Next.js 15, React 19, TypeScript, Tailwind CSS, Supabase for backend, and Vercel for deployment. All generated code follows best practices and is production-ready.",
  },
  {
    question: "Can I export the code?",
    answer:
      "Yes! You have full ownership of the generated code. You can export it to GitHub, download it as a ZIP file, or deploy it to your own hosting. The code is clean, well-documented, and ready to be customized.",
  },
  {
    question: "How much does it cost?",
    answer:
      "We offer a free tier to get you started, which includes a limited number of generations per month. For unlimited generations and advanced features, we have affordable paid plans. No credit card required for the free tier.",
  },
]

export function FAQSection() {
  return (
    <section className="relative py-24 px-4 bg-background overflow-hidden">
      {/* Subtle gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background-secondary/20 to-background pointer-events-none" />

      <div className="relative z-10 max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Frequently Asked{" "}
            <span className="bg-gradient-to-r from-[#F5D563] to-[#FFD700] bg-clip-text text-transparent">
              Questions
            </span>
          </h2>
          <p className="text-lg text-foreground-secondary max-w-2xl mx-auto">
            Everything you need to know about VIBD AI
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="relative"
        >
          {/* Glassmorphic container */}
          <div className="p-8 rounded-2xl bg-background-secondary/50 backdrop-blur-xl border border-border">
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((faq, index) => (
                <AccordionItem
                  key={index}
                  value={`item-${index}`}
                  className="border-border"
                >
                  <AccordionTrigger className="text-left text-foreground hover:text-foreground/80 py-4">
                    <span className="text-lg font-semibold pr-4">
                      {faq.question}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="text-foreground-secondary leading-relaxed">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          {/* Subtle glow */}
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#F5D563] to-[#FFD700] opacity-5 blur-3xl -z-10" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-12 text-center"
        >
          <p className="text-foreground-secondary mb-4">
            Still have questions?
          </p>
          <a
            href="mailto:support@vibd.ai"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-[#F5D563] to-[#FFD700] text-white hover:opacity-90 transition-opacity"
          >
            Contact Support
          </a>
        </motion.div>
      </div>
    </section>
  )
}
