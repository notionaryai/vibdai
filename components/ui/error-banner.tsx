'use client'

import * as React from 'react'
import { AlertTriangle, X, Wrench } from 'lucide-react'
import { Button } from './button'
import type { RuntimeError } from './preview-frame'

export interface ErrorBannerProps {
  error: RuntimeError
  onDismiss: () => void
  onFix: () => void
  isFixing?: boolean
}

/**
 * ErrorBanner Component
 *
 * Displays runtime errors from the generated app preview with a "Fix with AI" button.
 * Based on Lovable.dev's error banner pattern.
 *
 * Features:
 * - Shows error message and stack trace
 * - Extracts file location from stack trace
 * - "Fix with AI" button to auto-populate chat
 * - Dismissible banner
 */
export function ErrorBanner({ error, onDismiss, onFix, isFixing = false }: ErrorBannerProps) {
  // Extract filename from full path
  const getFileName = (file?: string) => {
    if (!file) return 'Unknown file'
    const parts = file.split('/')
    return parts[parts.length - 1]
  }

  // Format error location
  const getErrorLocation = () => {
    if (error.file) {
      const fileName = getFileName(error.file)
      if (error.line && error.column) {
        return `${fileName}:${error.line}:${error.column}`
      } else if (error.line) {
        return `${fileName}:${error.line}`
      }
      return fileName
    }
    return 'Unknown location'
  }

  // Shorten stack trace for display (first 3 lines)
  const getShortStack = () => {
    if (!error.stack) return null
    const lines = error.stack.split('\n').slice(0, 3)
    return lines.join('\n')
  }

  return (
    <div className="mx-3 mb-2 p-4 bg-red-500/10 border-2 border-red-500/30 rounded-lg animate-in fade-in slide-in-from-top-2 duration-300">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0" />
            <h3 className="text-lg font-semibold text-red-400">
              {error.source === 'build' ? 'Build Error' : 'Runtime Error'} Detected
            </h3>
            {error.source && (
              <span className="ml-auto text-xs px-2 py-1 rounded-full bg-red-900/30 text-red-300 border border-red-500/30">
                {error.source === 'build' ? 'Build Time' : 'Runtime'}
              </span>
            )}
          </div>

          {/* Error Message */}
          <div className="bg-red-900/20 p-3 rounded border border-red-500/20 mb-3">
            <p className="text-sm text-red-200 font-medium mb-1">
              {error.message}
            </p>

            {/* Error Location */}
            <p className="text-xs text-red-300/80 mt-2">
              📍 Location: <code className="font-mono bg-red-900/30 px-1.5 py-0.5 rounded">
                {getErrorLocation()}
              </code>
            </p>

            {/* Stack Trace (collapsed by default) */}
            {getShortStack() && (
              <details className="mt-2">
                <summary className="text-xs text-red-300/70 cursor-pointer hover:text-red-300 transition-colors">
                  View stack trace
                </summary>
                <pre className="mt-2 p-2 bg-red-900/50 rounded text-xs text-red-200 font-mono overflow-x-auto">
                  {getShortStack()}
                </pre>
              </details>
            )}
          </div>

          {/* Helpful Context */}
          <p className="text-xs text-gray-400 mb-3">
            💡 The app encountered an error during execution. Click "Fix with AI" to automatically repair the issue.
          </p>
        </div>

        {/* Dismiss Button */}
        <button
          onClick={onDismiss}
          className="ml-2 text-gray-400 hover:text-white transition-colors"
          aria-label="Dismiss error"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2">
        <Button
          onClick={onFix}
          disabled={isFixing}
          className="bg-red-500 hover:bg-red-600 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          size="sm"
        >
          {isFixing ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              Fixing...
            </>
          ) : (
            <>
              <Wrench className="h-4 w-4 mr-2" />
              Fix with AI
            </>
          )}
        </Button>

        <Button
          onClick={onDismiss}
          variant="outline"
          size="sm"
          className="border-gray-600 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors"
        >
          Dismiss
        </Button>
      </div>
    </div>
  )
}
