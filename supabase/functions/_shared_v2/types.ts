/**
 * Shared TypeScript Types for V2 File-by-File Generation System
 *
 * Version: 2.0.0
 * Created: November 4, 2025
 */

// ============================================================================
// Core Types
// ============================================================================

export interface AIResponse {
  content: string
  tokensUsed: number
  model: string
  provider: 'anthropic' | 'openai'
  cached?: boolean  // New in v2: track if response used cached prompt
  cacheCreationTokens?: number  // Tokens used to create cache
  cacheReadTokens?: number  // Tokens read from cache
}

// ============================================================================
// Intent Parsing Types
// ============================================================================

export interface ParsedIntent {
  appName: string
  appType: 'landing-page' | 'dashboard' | 'ai-tool' | 'ecommerce' | 'social' | 'productivity' | 'game' | 'other'
  description: string
  features: string[]
  requiresAuth: boolean
  requiresDatabase: boolean
  requiresPayments: boolean
  complexity: 'simple' | 'medium' | 'complex' | 'very-complex'
  estimatedFiles: number
  targetAudience?: string
  designPreferences?: {
    colorScheme?: string
    style?: 'modern' | 'minimal' | 'playful' | 'professional'
  }
}

// ============================================================================
// Architecture Planning Types
// ============================================================================

export interface ArchitecturePlan {
  files: FileDefinition[]
  totalFiles: number
  estimatedTokens: number
  generationOrder: string[]  // File paths in order they should be generated
  dependencies: Record<string, string[]>  // file path -> dependencies
  supabaseConfig?: SupabaseConfig
}

export interface FileDefinition {
  path: string
  type: 'component' | 'page' | 'api' | 'utility' | 'config' | 'style'
  purpose: string
  dependencies: string[]  // Other files this depends on
  estimatedTokens: number
  priority: number  // 1 = highest (generate first)
}

export interface SupabaseConfig {
  needsDatabase: boolean
  tables?: TableDefinition[]
  rpcFunctions?: RPCFunction[]
  edgeFunctions?: EdgeFunctionDefinition[]
  authConfig?: AuthConfig
  storageConfig?: StorageConfig
}

export interface TableDefinition {
  name: string
  columns: ColumnDefinition[]
  rlsPolicies: RLSPolicy[]
  indexes?: IndexDefinition[]
}

export interface ColumnDefinition {
  name: string
  type: string
  nullable: boolean
  unique?: boolean
  default?: string
  references?: {
    table: string
    column: string
  }
}

export interface RLSPolicy {
  name: string
  operation: 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE'
  using: string
  withCheck?: string
}

export interface IndexDefinition {
  name: string
  columns: string[]
  unique?: boolean
}

export interface RPCFunction {
  name: string
  parameters: { name: string; type: string }[]
  returnType: string
  body: string
}

export interface EdgeFunctionDefinition {
  name: string
  purpose: string
  dependencies: string[]
}

export interface AuthConfig {
  providers: ('email' | 'google' | 'github' | 'magic-link')[]
  requireEmailConfirmation: boolean
  mfaEnabled: boolean
}

export interface StorageConfig {
  buckets: {
    name: string
    public: boolean
    allowedMimeTypes?: string[]
  }[]
}

// ============================================================================
// File Generation Types
// ============================================================================

export interface FileGenerationRequest {
  fileDefinition: FileDefinition
  architecturePlan: ArchitecturePlan
  parsedIntent: ParsedIntent
  generatedFiles: Record<string, string>  // Already generated files (for context)
  useCache: boolean
}

export interface FileGenerationResponse {
  success: boolean
  filePath: string
  content: string
  tokensUsed: number
  cached: boolean
  error?: string
}

// ============================================================================
// Review & Fix Types
// ============================================================================

export interface ReviewRequest {
  files: Record<string, string>  // file path -> content
  architecturePlan: ArchitecturePlan
  parsedIntent: ParsedIntent
}

export interface ReviewResponse {
  success: boolean
  issues: CodeIssue[]
  fixes?: Record<string, string>  // file path -> fixed content
  allIssuesFixed: boolean
}

export interface CodeIssue {
  filePath: string
  type: 'error' | 'warning' | 'suggestion'
  message: string
  line?: number
  severity: 'critical' | 'high' | 'medium' | 'low'
  fixable: boolean
}

// ============================================================================
// Streaming & Progress Types
// ============================================================================

export interface StreamEvent {
  type: 'progress' | 'file_generated' | 'error' | 'complete'
  timestamp: string
  data: StreamEventData
}

export type StreamEventData =
  | ProgressEventData
  | FileGeneratedEventData
  | ErrorEventData
  | CompleteEventData

export interface ProgressEventData {
  phase: 'parsing' | 'planning' | 'schema' | 'generating' | 'reviewing' | 'completing'
  message: string
  percentage: number
  currentFile?: string
  filesCompleted: number
  totalFiles: number
}

export interface FileGeneratedEventData {
  filePath: string
  fileType: string
  tokensUsed: number
  cached: boolean
  filesCompleted: number
  totalFiles: number
}

export interface ErrorEventData {
  phase: string
  message: string
  recoverable: boolean
  retryAttempt?: number
}

export interface CompleteEventData {
  success: boolean
  files: Record<string, string>
  architecturePlan: ArchitecturePlan
  metadata: GenerationMetadata
}

export interface GenerationMetadata {
  totalFiles: number
  totalTokens: number
  cacheHits: number
  cacheMisses: number
  totalDurationMs: number
  phaseDurations: Record<string, number>
  model: string
  version: string
}

// ============================================================================
// Database Types (for build_jobs table updates)
// ============================================================================

export interface BuildJobUpdate {
  status: 'pending' | 'processing' | 'completed' | 'failed'
  progress_percentage: number
  current_step: string
  intermediate_outputs?: {
    parsedIntent?: ParsedIntent
    architecturePlan?: ArchitecturePlan
    generatedFiles?: Record<string, string>
    issues?: CodeIssue[]
  }
  final_result?: CompleteEventData
  error_message?: string
  started_at?: string
  completed_at?: string
}

// ============================================================================
// Prompt Caching Types
// ============================================================================

export interface CacheKey {
  operation: 'parse-intent' | 'plan-architecture' | 'generate-schema' | 'generate-file' | 'review-fix'
  hash: string  // SHA-256 hash of input parameters
}

export interface CachedPrompt {
  key: CacheKey
  prompt: string
  systemPrompt?: string
  createdAt: string
  expiresAt: string
  hitCount: number
}

// ============================================================================
// Error Types
// ============================================================================

export class GenerationError extends Error {
  constructor(
    message: string,
    public phase: string,
    public recoverable: boolean = false,
    public originalError?: Error
  ) {
    super(message)
    this.name = 'GenerationError'
  }
}

export class TokenLimitError extends GenerationError {
  constructor(
    message: string,
    public requestedTokens: number,
    public maxTokens: number
  ) {
    super(message, 'token-limit', false)
    this.name = 'TokenLimitError'
  }
}

export class ValidationError extends GenerationError {
  constructor(
    message: string,
    public validationErrors: string[]
  ) {
    super(message, 'validation', false)
    this.name = 'ValidationError'
  }
}
