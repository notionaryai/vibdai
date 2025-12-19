/**
 * Template Variable Replacement System
 * Handles replacing placeholders in template code with actual values
 */

import type { ParsedIntent } from './types.ts'

/**
 * Variable placeholders used in templates
 */
export const TEMPLATE_VARIABLES = {
  APP_NAME: '{{APP_NAME}}',
  APP_DESCRIPTION: '{{APP_DESCRIPTION}}',
  USER_NAME: '{{USER_NAME}}',
  USER_EMAIL: '{{USER_EMAIL}}',
  API_ENDPOINT: '{{API_ENDPOINT}}',
  SUPABASE_URL: '{{SUPABASE_URL}}',
  SUPABASE_ANON_KEY: '{{SUPABASE_ANON_KEY}}'
} as const

/**
 * Context for variable replacement
 */
export interface TemplateContext {
  appName: string
  appDescription: string
  userName?: string
  userEmail?: string
  apiEndpoint?: string
  supabaseUrl?: string
  supabaseAnonKey?: string
  customVariables?: Record<string, string>
}

/**
 * Create template context from parsed intent
 */
export function createTemplateContext(intent: ParsedIntent): TemplateContext {
  return {
    appName: intent.appName,
    appDescription: intent.description,
    apiEndpoint: '/api/chat',
    customVariables: {}
  }
}

/**
 * Replace all template variables in code
 */
export function replaceTemplateVariables(code: string, context: TemplateContext): string {
  let result = code

  // Replace standard variables
  result = result.replace(new RegExp(TEMPLATE_VARIABLES.APP_NAME, 'g'), context.appName)
  result = result.replace(new RegExp(TEMPLATE_VARIABLES.APP_DESCRIPTION, 'g'), context.appDescription)

  if (context.userName) {
    result = result.replace(new RegExp(TEMPLATE_VARIABLES.USER_NAME, 'g'), context.userName)
  }

  if (context.userEmail) {
    result = result.replace(new RegExp(TEMPLATE_VARIABLES.USER_EMAIL, 'g'), context.userEmail)
  }

  if (context.apiEndpoint) {
    result = result.replace(new RegExp(TEMPLATE_VARIABLES.API_ENDPOINT, 'g'), context.apiEndpoint)
  }

  if (context.supabaseUrl) {
    result = result.replace(new RegExp(TEMPLATE_VARIABLES.SUPABASE_URL, 'g'), context.supabaseUrl)
  }

  if (context.supabaseAnonKey) {
    result = result.replace(new RegExp(TEMPLATE_VARIABLES.SUPABASE_ANON_KEY, 'g'), context.supabaseAnonKey)
  }

  // Replace custom variables
  if (context.customVariables) {
    for (const [key, value] of Object.entries(context.customVariables)) {
      const placeholder = `{{${key}}}`
      result = result.replace(new RegExp(placeholder, 'g'), value)
    }
  }

  return result
}

/**
 * Extract all variables from template code
 */
export function extractVariablesFromCode(code: string): string[] {
  const variablePattern = /\{\{([A-Z_]+)\}\}/g
  const matches = [...code.matchAll(variablePattern)]
  return [...new Set(matches.map(match => match[1]))]
}

/**
 * Validate that all required variables have values
 */
export function validateTemplateContext(code: string, context: TemplateContext): {
  valid: boolean
  missingVariables: string[]
} {
  const requiredVariables = extractVariablesFromCode(code)
  const missingVariables: string[] = []

  const contextValues: Record<string, string | undefined> = {
    APP_NAME: context.appName,
    APP_DESCRIPTION: context.appDescription,
    USER_NAME: context.userName,
    USER_EMAIL: context.userEmail,
    API_ENDPOINT: context.apiEndpoint,
    SUPABASE_URL: context.supabaseUrl,
    SUPABASE_ANON_KEY: context.supabaseAnonKey,
    ...context.customVariables
  }

  for (const variable of requiredVariables) {
    if (!contextValues[variable]) {
      missingVariables.push(variable)
    }
  }

  return {
    valid: missingVariables.length === 0,
    missingVariables
  }
}
