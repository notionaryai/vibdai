/**
 * Template Configuration System
 * Handles loading and managing app templates
 */

import type { AppType } from './types.ts'

export interface TemplateComponent {
  name: string
  path: string
  variables: string[]
}

export interface TemplatePage {
  name: string
  path: string
  route: string
}

export interface SupabaseTable {
  name: string
  columns: string[]
}

export interface TemplateConfig {
  name: string
  type: AppType
  description: string
  version: string
  requiredFeatures: string[]
  optionalFeatures: string[]
  needsDatabase: boolean
  needsAuth: boolean
  authType?: 'email' | 'social' | 'both'
  integrations?: string[]
  components: TemplateComponent[]
  pages: TemplatePage[]
  supabaseTables?: SupabaseTable[]
  dependencies: Record<string, string>
}

/**
 * Template registry - maps app types to their configs
 */
export const TEMPLATE_REGISTRY: Record<AppType, string> = {
  'landing-page': 'templates/landing-page/config/template.json',
  'dashboard': 'templates/dashboard/config/template.json',
  'ai-tool': 'templates/ai-tool/config/template.json',
  'ecommerce': 'templates/ecommerce/config/template.json',
  'crud-app': 'templates/crud-app/config/template.json',
  'social': 'templates/crud-app/config/template.json', // Fallback to CRUD for now
  'other': 'templates/crud-app/config/template.json' // Fallback to CRUD for now
}

/**
 * Get template configuration for an app type
 */
export function getTemplateForAppType(appType: AppType): string {
  return TEMPLATE_REGISTRY[appType] || TEMPLATE_REGISTRY['other']
}

/**
 * Load template configuration from file system
 * Note: In Edge Functions, this would read from storage or be bundled
 */
export async function loadTemplateConfig(appType: AppType): Promise<TemplateConfig | null> {
  try {
    // In a real implementation, this would load from Supabase Storage or be bundled
    // For now, return a basic config based on app type
    return getDefaultTemplateConfig(appType)
  } catch (error) {
    console.error(`Failed to load template for ${appType}:`, error)
    return null
  }
}

/**
 * Get default template configuration for an app type
 */
function getDefaultTemplateConfig(appType: AppType): TemplateConfig {
  const configs: Record<AppType, TemplateConfig> = {
    'landing-page': {
      name: 'Landing Page',
      type: 'landing-page',
      description: 'Modern landing page with hero, features, and contact form',
      version: '1.0.0',
      requiredFeatures: ['hero', 'cta', 'contact-form'],
      optionalFeatures: ['testimonials', 'pricing', 'faq'],
      needsDatabase: false,
      needsAuth: false,
      components: [
        { name: 'Hero', path: 'components/Hero.tsx', variables: ['title', 'subtitle', 'ctaText', 'ctaLink'] },
        { name: 'Features', path: 'components/Features.tsx', variables: ['features'] },
        { name: 'ContactForm', path: 'components/ContactForm.tsx', variables: ['formEndpoint'] }
      ],
      pages: [
        { name: 'Home', path: 'pages/index.tsx', route: '/' }
      ],
      dependencies: {
        'react': '^18.2.0',
        'next': '^14.0.0',
        'tailwindcss': '^3.4.0'
      }
    },
    'dashboard': {
      name: 'Dashboard',
      type: 'dashboard',
      description: 'Admin dashboard with sidebar, charts, and data tables',
      version: '1.0.0',
      requiredFeatures: ['sidebar', 'stats', 'data-table'],
      optionalFeatures: ['charts', 'notifications', 'settings'],
      needsDatabase: true,
      needsAuth: true,
      authType: 'email',
      components: [
        { name: 'Sidebar', path: 'components/Sidebar.tsx', variables: ['menuItems'] },
        { name: 'StatsCard', path: 'components/StatsCard.tsx', variables: ['stats'] },
        { name: 'DataTable', path: 'components/DataTable.tsx', variables: ['columns', 'data'] }
      ],
      pages: [
        { name: 'Dashboard', path: 'pages/dashboard.tsx', route: '/dashboard' }
      ],
      supabaseTables: [
        { name: 'users', columns: ['id', 'email', 'name', 'created_at'] },
        { name: 'data', columns: ['id', 'user_id', 'title', 'value', 'created_at'] }
      ],
      dependencies: {
        'react': '^18.2.0',
        'next': '^14.0.0',
        'tailwindcss': '^3.4.0',
        '@supabase/supabase-js': '^2.38.0'
      }
    },
    'ai-tool': {
      name: 'AI Tool',
      type: 'ai-tool',
      description: 'AI-powered tool with chat interface',
      version: '1.0.0',
      requiredFeatures: ['chat-interface', 'ai-integration'],
      optionalFeatures: ['history', 'export'],
      needsDatabase: true,
      needsAuth: true,
      authType: 'email',
      integrations: ['openai'],
      components: [
        { name: 'ChatInterface', path: 'components/ChatInterface.tsx', variables: ['apiEndpoint'] },
        { name: 'ChatMessage', path: 'components/ChatMessage.tsx', variables: [] },
        { name: 'ChatInput', path: 'components/ChatInput.tsx', variables: [] }
      ],
      pages: [
        { name: 'Chat', path: 'pages/chat.tsx', route: '/chat' }
      ],
      supabaseTables: [
        { name: 'conversations', columns: ['id', 'user_id', 'title', 'created_at'] },
        { name: 'messages', columns: ['id', 'conversation_id', 'role', 'content', 'created_at'] }
      ],
      dependencies: {
        'react': '^18.2.0',
        'next': '^14.0.0',
        'tailwindcss': '^3.4.0',
        '@supabase/supabase-js': '^2.38.0'
      }
    },
    'ecommerce': {
      name: 'E-commerce',
      type: 'ecommerce',
      description: 'E-commerce store with products and cart',
      version: '1.0.0',
      requiredFeatures: ['product-list', 'cart', 'checkout'],
      optionalFeatures: ['reviews', 'wishlist', 'filters'],
      needsDatabase: true,
      needsAuth: true,
      authType: 'email',
      integrations: ['stripe'],
      components: [
        { name: 'ProductCard', path: 'components/ProductCard.tsx', variables: ['product'] },
        { name: 'ProductGrid', path: 'components/ProductGrid.tsx', variables: ['products'] },
        { name: 'Cart', path: 'components/Cart.tsx', variables: ['items'] }
      ],
      pages: [
        { name: 'Products', path: 'pages/products.tsx', route: '/products' },
        { name: 'Cart', path: 'pages/cart.tsx', route: '/cart' }
      ],
      supabaseTables: [
        { name: 'products', columns: ['id', 'name', 'description', 'price', 'image_url', 'stock', 'created_at'] },
        { name: 'orders', columns: ['id', 'user_id', 'total', 'status', 'created_at'] },
        { name: 'order_items', columns: ['id', 'order_id', 'product_id', 'quantity', 'price'] }
      ],
      dependencies: {
        'react': '^18.2.0',
        'next': '^14.0.0',
        'tailwindcss': '^3.4.0',
        '@supabase/supabase-js': '^2.38.0',
        '@stripe/stripe-js': '^2.0.0'
      }
    },
    'crud-app': {
      name: 'CRUD App',
      type: 'crud-app',
      description: 'Standard CRUD application',
      version: '1.0.0',
      requiredFeatures: ['list', 'create', 'update', 'delete'],
      optionalFeatures: ['search', 'filter', 'pagination'],
      needsDatabase: true,
      needsAuth: true,
      authType: 'email',
      components: [
        { name: 'ItemList', path: 'components/ItemList.tsx', variables: ['items'] },
        { name: 'ItemForm', path: 'components/ItemForm.tsx', variables: ['onSubmit', 'initialData'] },
        { name: 'ItemCard', path: 'components/ItemCard.tsx', variables: ['item', 'onEdit', 'onDelete'] }
      ],
      pages: [
        { name: 'Items', path: 'pages/items.tsx', route: '/items' }
      ],
      supabaseTables: [
        { name: 'items', columns: ['id', 'user_id', 'title', 'description', 'status', 'created_at', 'updated_at'] }
      ],
      dependencies: {
        'react': '^18.2.0',
        'next': '^14.0.0',
        'tailwindcss': '^3.4.0',
        '@supabase/supabase-js': '^2.38.0'
      }
    },
    'social': {
      name: 'Social App',
      type: 'social',
      description: 'Social networking application',
      version: '1.0.0',
      requiredFeatures: ['posts', 'comments', 'likes'],
      optionalFeatures: ['messaging', 'notifications'],
      needsDatabase: true,
      needsAuth: true,
      authType: 'both',
      components: [
        { name: 'ItemList', path: 'components/ItemList.tsx', variables: ['items'] },
        { name: 'ItemForm', path: 'components/ItemForm.tsx', variables: ['onSubmit'] },
        { name: 'ItemCard', path: 'components/ItemCard.tsx', variables: ['item'] }
      ],
      pages: [
        { name: 'Items', path: 'pages/items.tsx', route: '/items' }
      ],
      supabaseTables: [
        { name: 'items', columns: ['id', 'user_id', 'title', 'description', 'created_at'] }
      ],
      dependencies: {
        'react': '^18.2.0',
        'next': '^14.0.0',
        'tailwindcss': '^3.4.0',
        '@supabase/supabase-js': '^2.38.0'
      }
    },
    'other': {
      name: 'Custom App',
      type: 'other',
      description: 'Custom application',
      version: '1.0.0',
      requiredFeatures: [],
      optionalFeatures: [],
      needsDatabase: false,
      needsAuth: false,
      components: [],
      pages: [],
      dependencies: {
        'react': '^18.2.0',
        'next': '^14.0.0',
        'tailwindcss': '^3.4.0'
      }
    }
  }

  return configs[appType] || configs['other']
}
