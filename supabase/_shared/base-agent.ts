/**
 * Base Agent Class
 * Abstract class that all specialized agents inherit from.
 *
 * Created: Phase 0, Step 0.1.2 of Multi-Agent Migration
 */

import type { AgentRequest, AgentResponse } from './agent-protocol.ts'

/**
 * Abstract base class for all agents in the multi-agent system.
 * Each specialized agent (Architecture, Frontend, Backend, etc.) extends this class.
 */
export abstract class BaseAgent {
  /**
   * Name of this agent (e.g., "architecture-agent", "frontend-agent")
   * Must be implemented by each specialized agent.
   */
  abstract name: string

  /**
   * Main execution method that performs the agent's task.
   * Must be implemented by each specialized agent.
   *
   * @param request - The request containing task details and input data
   * @returns Promise resolving to the agent's response
   */
  abstract execute(request: AgentRequest): Promise<AgentResponse>

  /**
   * Helper method to create standardized agent responses.
   * Ensures all agents return consistent response structure.
   *
   * @param taskId - Task ID from the original request
   * @param success - Whether the task completed successfully
   * @param output - Output data (only if success=true)
   * @param error - Error message (only if success=false)
   * @param metadata - Optional performance/tracking data
   * @returns Properly formatted AgentResponse
   */
  protected createResponse(
    taskId: string,
    success: boolean,
    output?: any,
    error?: string,
    metadata?: { tokensUsed?: number; duration?: number }
  ): AgentResponse {
    return {
      agentName: this.name,
      taskId,
      success,
      output,
      error,
      metadata,
    }
  }
}
