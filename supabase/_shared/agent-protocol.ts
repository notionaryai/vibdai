/**
 * Agent Communication Protocol (v1.0)
 * Defines how agents send requests and receive responses in the multi-agent system.
 *
 * Created: Phase 0, Step 0.1.1 of Multi-Agent Migration
 */

/**
 * Request structure for calling an agent
 */
export interface AgentRequest {
  /** Name of the agent being called (e.g., "architecture-agent", "frontend-agent") */
  agentName: string

  /** Unique identifier for this task (for tracking and logging) */
  taskId: string

  /** Input data the agent needs to perform its task */
  input: any

  /** Optional contextual information (e.g., chat history, user preferences) */
  context?: Record<string, any>
}

/**
 * Response structure from an agent after completing work
 */
export interface AgentResponse {
  /** Name of the agent that performed the work */
  agentName: string

  /** Same task ID from the request (for matching responses to requests) */
  taskId: string

  /** Whether the agent completed successfully */
  success: boolean

  /** Output data from the agent (only present if success=true) */
  output?: any

  /** Error message if agent failed (only present if success=false) */
  error?: string

  /** Optional metadata about the execution */
  metadata?: {
    /** Number of AI tokens used */
    tokensUsed?: number

    /** Time taken in milliseconds */
    duration?: number
  }
}
