/**
 * Shared Types for Edge Functions
 */

/**
 * App types that can be generated
 */
export type AppType =
  | 'landing-page'    // Marketing/landing pages
  | 'dashboard'       // Admin dashboards with charts/tables
  | 'ai-tool'         // AI-powered applications
  | 'crud-app'        // Standard CRUD applications
  | 'ecommerce'       // E-commerce/shopping apps
  | 'social'          // Social media apps
  | 'game'            // Games and interactive experiences
  | 'other'           // Other types

/**
 * Complexity levels
 */
export type ComplexityLevel = 'simple' | 'medium' | 'complex'

/**
 * Intent types for user requests
 */
export type IntentType =
  | 'question' // User is asking a question (no code generation)
  | 'create'   // Create a new app from scratch
  | 'fix'      // Fix issues with the current app
  | 'modify'   // Modify/enhance the current app

/**
 * Parsed intent from user prompt
 */
export interface ParsedIntent {
  intentType: IntentType          // Type of intent (question/create/fix/modify)

  // For question intent
  directAnswer?: string           // Direct answer to user's question (when intentType === 'question')

  // For create/fix/modify intents
  appType: AppType
  appName: string
  description: string
  features: string[]
  needsDatabase: boolean
  needsAuth: boolean
  authType?: 'email' | 'social' | 'both'
  integrations: string[]
  complexity: ComplexityLevel
  suggestedTech: string[]

  // Optional fields for fix/modify intents
  issueDescription?: string       // Description of the issue to fix
  currentAppContext?: {           // Context about current app
    appName?: string
    appType?: AppType
    components?: string[]
    files?: string[]
  }
}

/**
 * Architecture plan for an application
 */
export interface Architecture {
  projectName: string
  pages: {
    path: string
    name: string
    purpose: string
    components: string[]
    requiresAuth?: boolean
  }[]
  stateManagement: {
    globalState: Record<string, string>
    stateLocation: string
  }
  componentSpecs: Record<string, {
    props: string[]
    responsibilities: string[]
    state: string[]
  }>
  dataFlow: string
}

/**
 * Code validation error
 * Used by Fixing Agent to track detected errors
 */
export interface CodeError {
  file: string                                    // File path where error was found
  message: string                                 // Human-readable error description
  type: 'import' | 'vite' | 'react' | 'router' | 'required'  // Error category
  line?: number                                   // Optional line number
  details?: string                                // Additional context about the error
}

/**
 * Validation check result
 * Used by Testing Agent to report individual check results
 */
export interface ValidationCheck {
  name: string           // Check name (e.g., "Required Files", "React Imports")
  passed: boolean        // Whether check passed
  message?: string       // Optional detail message (used for failures/warnings)
}

/**
 * Testing Agent Result
 * Comprehensive validation report (always success=true, non-blocking)
 */
export interface TestingResults {
  allPassed: boolean             // True if all checks passed
  checks: ValidationCheck[]      // Individual check results
  warnings: string[]             // Array of warning messages from failed checks
  fileCount: number              // Number of files validated
}
