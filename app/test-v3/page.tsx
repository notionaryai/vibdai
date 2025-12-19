'use client'

import { useState } from 'react'
import { useV3Generation } from '@/lib/hooks/useV3Generation'
import { V3Progress } from '@/components/generation/V3Progress'

export default function TestV3Page() {
  const [prompt, setPrompt] = useState('Create a simple todo app with task creation and completion')
  const v3 = useV3Generation()

  const handleTest = async () => {
    console.log('[TestV3] Starting generation with prompt:', prompt)
    const result = await v3.startGenerationLegacy(prompt)  // Using legacy mode for test page
    console.log('[TestV3] Generation complete:', result.allFiles ? Object.keys(result.allFiles).length : 0, 'files')
  }

  return (
    <div className="min-h-screen p-8 max-w-4xl mx-auto bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold mb-2 text-gray-900 dark:text-white">
          V3 Generation Test
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-8">
          Test the new Bolt.new-style single-stream generation system
        </p>

        <div className="space-y-4 mb-8">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Prompt
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full h-32 p-4 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              placeholder="Enter your prompt..."
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleTest}
              disabled={v3.isGenerating || !prompt.trim()}
              className="px-6 py-3 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {v3.isGenerating ? 'Generating...' : 'Start V3 Generation'}
            </button>

            {v3.isGenerating && (
              <button
                onClick={() => v3.cancelGeneration()}
                className="px-6 py-3 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors"
              >
                Cancel
              </button>
            )}

            {!v3.isGenerating && (v3.files && Object.keys(v3.files).length > 0) && (
              <button
                onClick={() => v3.reset()}
                className="px-6 py-3 bg-gray-500 text-white rounded-lg font-medium hover:bg-gray-600 transition-colors"
              >
                Reset
              </button>
            )}
          </div>

          {/* Quick test buttons */}
          <div className="flex flex-wrap gap-2">
            <span className="text-sm text-gray-600 dark:text-gray-400 mr-2">Quick tests:</span>
            <button
              onClick={() => setPrompt('Create a simple todo app')}
              className="px-3 py-1 text-sm bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
            >
              Todo App
            </button>
            <button
              onClick={() => setPrompt('Build a fitness tracking app with workout logging')}
              className="px-3 py-1 text-sm bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
            >
              Fitness Tracker
            </button>
            <button
              onClick={() => setPrompt('Create a dashboard with charts and metrics')}
              className="px-3 py-1 text-sm bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
            >
              Dashboard
            </button>
          </div>
        </div>

        {/* Error Display */}
        {v3.error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 p-4 rounded-lg mb-4">
            <strong>Error:</strong> {v3.error}
          </div>
        )}

        {/* Progress Display */}
        <V3Progress generation={v3} />

        {/* Generated Files Display */}
        {v3.files && Object.keys(v3.files).length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Generated Files ({Object.keys(v3.files).length})
              </h2>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {v3.tokensUsed.toLocaleString()} tokens • {(v3.duration / 1000).toFixed(1)}s
              </div>
            </div>

            <div className="space-y-2">
              {Object.entries(v3.files).map(([path, content]) => (
                <details
                  key={path}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
                >
                  <summary className="cursor-pointer font-mono text-sm p-3 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                    <span className="text-blue-600 dark:text-blue-400">{path}</span>
                    <span className="text-gray-500 dark:text-gray-400 ml-2">
                      ({content.split('\n').length} lines)
                    </span>
                  </summary>
                  <pre className="p-4 bg-gray-900 text-gray-100 overflow-x-auto text-xs">
                    <code>{content}</code>
                  </pre>
                </details>
              ))}
            </div>
          </div>
        )}

        {/* Stream Text (Debug) */}
        {v3.streamText && (
          <details className="mt-8">
            <summary className="cursor-pointer text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200">
              Show raw stream text ({v3.streamText.length.toLocaleString()} chars)
            </summary>
            <pre className="mt-2 p-4 bg-gray-900 text-gray-100 rounded overflow-x-auto text-xs max-h-96">
              {v3.streamText}
            </pre>
          </details>
        )}
      </div>
    </div>
  )
}
