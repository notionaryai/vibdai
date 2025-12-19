/**
 * Architecture Agent - React + Vite Edition
 * Plans React Router-based application structure
 */

import { BaseAgent } from './base-agent.ts'
import type { AgentRequest, AgentResponse } from './agent-protocol.ts'
import type { ParsedIntent } from './types.ts'
import { callAIWithFallback } from './ai-fallback.ts'
import { buildArchitecturePrompt } from './prompts.ts'

/**
 * React + Vite Architecture Output
 */
export interface Architecture {
  projectName: string
  framework: 'react-vite'
  pages: Array<{
    path: string
    name: string
    component: string
    file: string
    requiresAuth?: boolean
  }>
  router: {
    file: string
    type: 'react-router-dom'
  }
  components: string[]
  stateManagement: string
  styling: 'tailwindcss'
  dataFlow: string
}

/**
 * Architecture Agent for React + Vite
 */
export class ArchitectureAgent extends BaseAgent {
  name = 'architecture-agent'

  async execute(request: AgentRequest): Promise<AgentResponse> {
    const startTime = Date.now()

    try {
      const { parsedIntent } = request.input as { parsedIntent: ParsedIntent }

      console.log(`[${this.name}] Planning React + Vite architecture for: ${parsedIntent.appName}`)

      // Build prompt using shared function
      const prompt = buildArchitecturePrompt(parsedIntent)

      // Call AI with automatic fallback
      const aiResponse = await callAIWithFallback(prompt, 4000)
      const responseText = aiResponse.content

      // Parse JSON (remove markdown if present)
      let jsonText = responseText.trim()
      if (jsonText.startsWith('```')) {
        const match = jsonText.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/)
        jsonText = match ? match[1] : jsonText.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '')
      }

      const architecture: Architecture = JSON.parse(jsonText)

      // Validate
      if (!architecture.pages || architecture.pages.length === 0) {
        throw new Error('Architecture must include at least one page')
      }

      console.log(`[${this.name}] ✅ Planned ${architecture.pages.length} pages, ${architecture.components.length} components`)

      return this.createResponse(
        request.taskId,
        true,
        architecture,
        undefined,
        {
          tokensUsed: aiResponse.tokensUsed,
          duration: Date.now() - startTime,
          model: aiResponse.model,
          provider: aiResponse.provider
        }
      )

    } catch (error) {
      console.error(`[${this.name}] Error:`, error instanceof Error ? error.message : 'Unknown error')
      return this.createResponse(
        request.taskId,
        false,
        undefined,
        error instanceof Error ? error.message : 'Unknown error',
        { duration: Date.now() - startTime }
      )
    }
  }
}
