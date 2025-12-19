/**
 * Orchestrator - Coordinates all agents in the React + Vite generation pipeline
 * Phase 6, Step 6.1 of React + Vite Migration
 */

import { BaseAgent } from './base-agent.ts'
import type { ParsedIntent, Architecture, TestingResults } from './types.ts'

/**
 * Progress callback for UI updates
 */
export type ProgressCallback = (message: string, phase?: string, percentage?: number) => void

/**
 * Orchestration result returned to caller
 */
export interface OrchestrationResult {
  success: boolean
  files?: Record<string, string>
  architecture?: Architecture
  testingResults?: TestingResults
  error?: string
  metadata: {
    totalDuration: number
    architectureDuration: number
    frontendDuration: number
    fixingDuration: number
    fixingIterations?: number
    testingDuration: number
  }
}

/**
 * Orchestrator coordinates all agents in sequence:
 * 1. Architecture Agent → Plan structure
 * 2. Frontend Agent → Generate code
 * 3. Fixing Agent → Loop until clean (blocking)
 * 4. Testing Agent → Final validation (non-blocking)
 */
export class Orchestrator {
  private agents: Map<string, BaseAgent> = new Map()

  /**
   * Register an agent for use in orchestration
   * @param name - Agent identifier (e.g., 'architecture', 'frontend', 'fixing', 'testing')
   * @param agent - BaseAgent instance
   */
  registerAgent(name: string, agent: BaseAgent): void {
    this.agents.set(name, agent)
    console.log(`[Orchestrator] Registered agent: ${name}`)
  }

  /**
   * Main orchestration method - coordinates all agents
   * @param parsedIntent - User intent from parse-intent function
   * @param onProgress - Optional progress callback for UI updates
   * @returns Complete orchestration result
   */
  async orchestrate(
    parsedIntent: ParsedIntent,
    onProgress?: ProgressCallback
  ): Promise<OrchestrationResult> {
    const startTime = Date.now()
    const metadata = {
      totalDuration: 0,
      architectureDuration: 0,
      frontendDuration: 0,
      fixingDuration: 0,
      testingDuration: 0
    }

    try {
      console.log('[Orchestrator] Starting orchestration...')
      onProgress?.('🚀 Starting app generation...', 'init', 0)

      // PHASE 1: Architecture Planning
      console.log('[Orchestrator] Phase 1: Architecture Planning')
      onProgress?.('🏗️ Planning architecture...', 'architecture', 20)

      const architectureAgent = this.agents.get('architecture')
      if (!architectureAgent) {
        throw new Error('Architecture agent not registered')
      }

      const archStartTime = Date.now()
      const archResponse = await architectureAgent.execute({
        agentName: 'architecture-agent',
        taskId: `arch-${Date.now()}`,
        input: { parsedIntent }
      })
      metadata.architectureDuration = Date.now() - archStartTime

      if (!archResponse.success) {
        throw new Error(`Architecture Agent failed: ${archResponse.error}`)
      }

      const architecture = archResponse.output as Architecture
      console.log(`[Orchestrator] Architecture plan created: ${architecture.projectName}`)

      // PHASE 2: Frontend Generation
      console.log('[Orchestrator] Phase 2: Frontend Generation')
      onProgress?.('⚛️ Generating React components...', 'frontend', 40)

      const frontendAgent = this.agents.get('frontend')
      if (!frontendAgent) {
        throw new Error('Frontend agent not registered')
      }

      const frontendStartTime = Date.now()
      const frontendResponse = await frontendAgent.execute({
        agentName: 'frontend-agent',
        taskId: `frontend-${Date.now()}`,
        input: { parsedIntent, architecture }
      })
      metadata.frontendDuration = Date.now() - frontendStartTime

      if (!frontendResponse.success) {
        throw new Error(`Frontend Agent failed: ${frontendResponse.error}`)
      }

      let files = frontendResponse.output as Record<string, string>
      console.log(`[Orchestrator] Generated ${Object.keys(files).length} files`)

      // PHASE 3: Fixing & Iteration (CRITICAL - BLOCKS UNTIL CLEAN)
      console.log('[Orchestrator] Phase 3: Fixing & Iteration')
      onProgress?.('🔧 Validating and fixing code...', 'fixing', 60)

      const fixingAgent = this.agents.get('fixing')
      if (!fixingAgent) {
        throw new Error('Fixing agent not registered')
      }

      const fixingStartTime = Date.now()
      const fixingResponse = await fixingAgent.execute({
        agentName: 'fixing-agent',
        taskId: `fixing-${Date.now()}`,
        input: { files }
      })
      metadata.fixingDuration = Date.now() - fixingStartTime

      if (!fixingResponse.success) {
        throw new Error(`Fixing Agent failed: ${fixingResponse.error}`)
      }

      // Update files with fixed version
      files = fixingResponse.output.files as Record<string, string>
      metadata.fixingIterations = fixingResponse.output.iterations || 0
      console.log(`[Orchestrator] Code fixed in ${metadata.fixingIterations} iteration(s)`)

      // PHASE 4: Final Testing (non-blocking)
      console.log('[Orchestrator] Phase 4: Final Testing')
      onProgress?.('🧪 Running final tests...', 'testing', 80)

      const testingAgent = this.agents.get('testing')
      if (!testingAgent) {
        throw new Error('Testing agent not registered')
      }

      const testingStartTime = Date.now()
      const testingResponse = await testingAgent.execute({
        agentName: 'testing-agent',
        taskId: `testing-${Date.now()}`,
        input: { files }
      })
      metadata.testingDuration = Date.now() - testingStartTime

      // Testing Agent always succeeds (non-blocking)
      const testingResults = testingResponse.output as TestingResults
      console.log(`[Orchestrator] Testing complete: ${testingResults.allPassed ? 'All checks passed' : `${testingResults.warnings.length} warnings`}`)

      // Complete
      metadata.totalDuration = Date.now() - startTime
      console.log(`[Orchestrator] Orchestration complete in ${metadata.totalDuration}ms`)
      onProgress?.('✅ Generation complete!', 'complete', 100)

      return {
        success: true,
        files,
        architecture,
        testingResults,
        metadata
      }

    } catch (error) {
      metadata.totalDuration = Date.now() - startTime
      const errorMessage = error instanceof Error ? error.message : 'Unknown orchestration error'

      console.error('[Orchestrator] Orchestration failed:', errorMessage)
      onProgress?.(`❌ Generation failed: ${errorMessage}`, 'error', 0)

      return {
        success: false,
        error: errorMessage,
        metadata
      }
    }
  }

  /**
   * Check if all required agents are registered
   */
  isReady(): boolean {
    const required = ['architecture', 'frontend', 'fixing', 'testing']
    return required.every(name => this.agents.has(name))
  }

  /**
   * Get list of registered agents
   */
  getRegisteredAgents(): string[] {
    return Array.from(this.agents.keys())
  }
}
