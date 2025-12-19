Product Requirements Document (PRD)
Product Name: Vibd AI
Domain: vibd.ai
Tagline: “Just vibe it. We’ll build it.”
⸻
1. Executive Summary
Vibd AI is an agentic AI-native platform designed to turn natural language prompts into full-
stack, production-ready applications. Through a system of orchestrated autonomous agents,
Vibd AI will parse, plan, generate, deploy, and iterate apps using advanced LLMs, scalable
infrastructure, and modular integration capabilities.
⸻
2. MVP Goals
Primary Objective: Build an MVP that can transform a user’s natural language prompt into a
functioning web app deployed on a subdomain.
Scope of MVP (V1):
• Handle user input through a web prompt interface.
• Parse intent using LLMs.
• Build front-end and back-end based on interpreted prompt.
• Set up a working deployment pipeline with live URL.
• Implement credit-based usage system.
• Deliver usable output for at least 5 core use cases.
⸻
3. MVP Development Modules
Module 1: Prompt Interface & Session Layer
• Stack: Next.js (React), TailwindCSS, Auth.js
• Features:
• Login/signup (Google, email)
• Prompt input UI (chat-like interface)
• History of builds
• Credit usage display
Module 2: LLM Prompt Parsing & Agent Planning
• Stack: Python (FastAPI), LangChain, OpenAI GPT-4o, Claude 3
• Features:
• Intent classification
• Functional decomposition (DB, API, UI, integrations)
• Task splitting for agents
• Prompt memory + RAG from examples
Module 3: Frontend Generation Agent
• Stack: Node.js, JSX/React Generator
• Responsibilities:
• UI layout with TailwindCSS
• Page routing (React Router / Next.js)
• Component auto-generation (Hero, CTA, Form, etc.)
Module 4: Backend Generation Agent
• Stack: Express.js or FastAPI (Python)
• Responsibilities:
• REST APIs with authentication (JWT or Clerk.dev)
• Database schema generation (Supabase/Postgres)
• Webhooks, email, payment (Stripe SDK)
Module 5: Deployment Engine
• Stack: Vercel API, Cloudflare Workers, Railway CLI
• Features:
• Auto-deploy build outputs
• Connect subdomain / auto-provision SSL
• Store logs + live URL status
Module 6: Credit & Billing System
• Stack: Stripe Billing, Supabase Functions
• Features:
• 1 credit per build or preview
• Top-up with Stripe checkout
• Admin usage dashboard
Module 7: Template Builder & Registry
• Templates:
• Landing page (CTA + form)
• Chatbot UI (LLM agent integration)
• AI tools (text/image generation)
• Stripe checkout form
• Dashboard + auth
⸻
4. Technical Architecture
System Diagram:
• Frontend (Next.js)
• Auth (Clerk.dev)
• API Gateway (FastAPI)
• LLM Orchestration (LangChain + GPT-4o)
• Code Gen Agents
• CI/CD (Vercel or Railway)
• DB (Supabase)
• Stripe + Billing
Data Flow:
User prompt → Intent parse → Agent plan → Code generation → Build → Deploy → Live URL
⸻