/**
 * V3 Progress Component - Real-Time Generation Display
 *
 * Shows live progress of V3 single-stream generation with file-by-file updates.
 * Displays current file being generated and completed files list.
 *
 * Version: 3.0.0
 * Created: November 8, 2025
 */

'use client'

import React from 'react'
import { Check, Code2, Database, FileText, Loader2 } from 'lucide-react'
import type { V3GenerationState } from '@/lib/hooks/useV3Generation'

interface V3ProgressProps {
  generation: V3GenerationState
}

export function V3Progress({ generation }: V3ProgressProps) {
  const {
    isGenerating,
    progress,
    completedFiles,
    currentFile,
    currentFileContent,
    tokensUsed,
    duration
  } = generation

  if (!isGenerating && progress === 0) {
    return null
  }

  // Get file icon based on path
  const getFileIcon = (filePath: string) => {
    if (filePath.includes('migrations') || filePath.includes('.sql')) {
      return <Database className="w-4 h-4 text-blue-500" />
    }
    if (filePath.endsWith('.tsx') || filePath.endsWith('.jsx')) {
      return <Code2 className="w-4 h-4 text-green-500" />
    }
    return <FileText className="w-4 h-4 text-gray-500" />
  }

  // Format file path for display
  const formatFilePath = (path: string) => {
    const parts = path.split('/')
    return parts.length > 2 ? `.../${parts.slice(-2).join('/')}` : path
  }

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          {isGenerating ? 'Generating Application...' : 'Generation Complete'}
        </h3>
        {isGenerating && (
          <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
        )}
        {!isGenerating && progress === 100 && (
          <Check className="w-5 h-5 text-green-500" />
        )}
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600 dark:text-gray-400">Progress</span>
          <span className="font-medium text-gray-900 dark:text-white">{progress}%</span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Current File */}
      {currentFile && isGenerating && (
        <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded p-3 space-y-2">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>Generating:</span>
          </div>
          <div className="flex items-center gap-2">
            {getFileIcon(currentFile)}
            <code className="text-sm font-mono text-gray-900 dark:text-white">
              {formatFilePath(currentFile)}
            </code>
          </div>
          {currentFileContent && (
            <div className="text-xs text-gray-500 dark:text-gray-500">
              {currentFileContent.split('\n').length} lines
            </div>
          )}
        </div>
      )}

      {/* Completed Files */}
      {completedFiles.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Completed Files
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {completedFiles.length} files
            </span>
          </div>
          <div className="max-h-32 overflow-y-auto space-y-1">
            {completedFiles.slice(-5).reverse().map((filePath, index) => (
              <div
                key={`${filePath}-${index}`}
                className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 py-1"
              >
                <Check className="w-3 h-3 text-green-500 flex-shrink-0" />
                {getFileIcon(filePath)}
                <code className="font-mono truncate">{formatFilePath(filePath)}</code>
              </div>
            ))}
            {completedFiles.length > 5 && (
              <div className="text-xs text-gray-400 dark:text-gray-500 pl-6">
                +{completedFiles.length - 5} more files
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stats */}
      {!isGenerating && progress === 100 && (
        <div className="pt-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <span>{tokensUsed.toLocaleString()} tokens</span>
          <span>{(duration / 1000).toFixed(1)}s</span>
          <span>{completedFiles.length} files</span>
        </div>
      )}
    </div>
  )
}
