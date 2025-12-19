'use client'

import { useState, useEffect, useRef } from 'react'
import { PreviewFrame } from './preview-frame'
import { WebContainerManager } from '@/lib/webcontainer-manager'
import { BuildErrorAccumulator, isSuccessfulBuild, shouldIgnoreLine } from '@/lib/utils/build-error-parser'

import type { RuntimeError } from './preview-frame'

/**
 * Props for WebContainerPreview component
 */
interface WebContainerPreviewProps {
  files: Record<string, string>
  changedFiles?: string[]  // NEW: List of files that actually changed (for selective updates)
  appName: string
  className?: string
  onError?: (error: RuntimeError) => void
}

/**
 * WebContainerPreview Component
 *
 * Uses WebContainerManager for application-level WebContainer instance.
 * The manager ensures only ONE WebContainer instance exists per page load,
 * preventing the "Only a single WebContainer instance can be booted" error.
 *
 * This component simply:
 * 1. Gets the WebContainer instance from the manager (boots on first use)
 * 2. Updates files when they change (no remount needed)
 * 3. Shows loading/error/preview UI
 * 4. NO cleanup on unmount (manager handles teardown on page close)
 *
 * @example
 * <WebContainerPreview
 *   files={generatedFiles}
 *   appName="My App"
 *   className="w-full h-[600px]"
 * />
 */
export function WebContainerPreview({ files, changedFiles = [], appName, className, onError }: WebContainerPreviewProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [terminalOutput, setTerminalOutput] = useState<string[]>([])
  const [showTerminal, setShowTerminal] = useState(false)

  // Build error detection
  const errorAccumulator = useRef(new BuildErrorAccumulator())
  const recentBuildErrors = useRef<Set<string>>(new Set())

  // Set up server-ready listener (runs once per mount)
  useEffect(() => {
    console.log('[WebContainerPreview] Setting up server-ready listener')

    const unsubscribe = WebContainerManager.onServerReady((port, url) => {
      console.log('[WebContainerPreview] Server ready:', url)
      setPreviewUrl(url)
      setIsLoading(false)
      addTerminalOutput(`[WebContainer] Dev server ready at ${url}`)
    })

    // No cleanup of WebContainer itself - manager handles that
    // Only cleanup our callback subscription
    return () => {
      console.log('[WebContainerPreview] Component unmounting, cleaning up callback')
      unsubscribe()
    }
  }, [])

  // Update files whenever they change
  useEffect(() => {
    if (!files || Object.keys(files).length === 0) {
      console.log('[WebContainerPreview] No files to mount')
      return
    }

    console.log('[WebContainerPreview] Files changed, updating WebContainer...')
    updateFilesInContainer()
  }, [files])

  /**
   * Update files in WebContainer and run build
   */
  async function updateFilesInContainer() {
    try {
      // CRITICAL FIX: Detect if this is an UPDATE vs initial generation
      const isUpdate = previewUrl !== null

      if (isUpdate) {
        // This is an UPDATE - use SELECTIVE file updates for better performance
        console.log('[WebContainerPreview] 🔄 Detected update - using selective file updates')
        addTerminalOutput('[WebContainer] Selective update in progress...')

        if (changedFiles.length > 0) {
          // Use selective update method (fs.writeFile for each changed file)
          console.log(`[WebContainerPreview] Using selective update for ${changedFiles.length} files`)
          await WebContainerManager.updateFilesSelective(files, changedFiles)
          addTerminalOutput(`[WebContainer] ✅ Updated ${changedFiles.length} changed files`)
          addTerminalOutput(`[WebContainer] Files: ${changedFiles.join(', ')}`)
        } else {
          // No changed files - nothing to do
          console.log('[WebContainerPreview] No files changed, skipping update')
          addTerminalOutput('[WebContainer] No file changes detected')
        }

        // Vite HMR will automatically reload the changed modules
        // Preview stays visible, app updates smoothly without full reload
      } else {
        // This is INITIAL generation - full setup needed
        console.log('[WebContainerPreview] 🚀 Initial generation - full setup')
        setIsLoading(true)
        setError(null)
        addTerminalOutput('[WebContainer] Initial setup - mounting all files...')

        // Use bulk mount for initial load (optimal for many files at once)
        await WebContainerManager.updateFiles(files)
        addTerminalOutput(`[WebContainer] Mounted ${Object.keys(files).length} files`)

        // Run npm install
        addTerminalOutput('[WebContainer] Running npm install...')
        const installExitCode = await WebContainerManager.npmInstall()

        if (installExitCode !== 0) {
          throw new Error('npm install failed')
        }

        addTerminalOutput('[WebContainer] npm install completed')

        // Start dev server
        addTerminalOutput('[WebContainer] Starting Vite dev server...')
        await WebContainerManager.startDevServer((output) => {
          addTerminalOutput(output)
        })
      }

    } catch (err) {
      console.error('[WebContainerPreview] Error updating files:', err)
      setError(err instanceof Error ? err.message : 'Failed to update files')
      setIsLoading(false)
      addTerminalOutput(`[WebContainer] Update error: ${err instanceof Error ? err.message : 'Unknown error'}`)
    }
  }

  /**
   * Add terminal output and parse for build errors
   */
  function addTerminalOutput(line: string) {
    // Add to terminal display
    setTerminalOutput((prev) => [...prev, line])

    // Skip lines that shouldn't be parsed
    if (shouldIgnoreLine(line)) {
      return
    }

    // Check for successful build (clear errors)
    if (isSuccessfulBuild(line)) {
      console.log('[WebContainerPreview] Successful build detected, clearing errors')
      errorAccumulator.current.reset()
      recentBuildErrors.current.clear()
      // Note: Actual error clearing happens in parent component via state
      return
    }

    // Parse for build errors
    const buildError = errorAccumulator.current.processLine(line)
    if (buildError && onError) {
      // Create unique key for deduplication
      const errorKey = `${buildError.message}:${buildError.file || ''}:${buildError.line || ''}`

      // Check if we've already reported this error recently
      if (!recentBuildErrors.current.has(errorKey)) {
        console.log('[WebContainerPreview] Build error detected:', buildError)

        recentBuildErrors.current.add(errorKey)

        // Trigger error callback
        onError({
          message: buildError.message,
          file: buildError.file,
          line: buildError.line,
          column: buildError.column,
          stack: buildError.snippet,
          timestamp: Date.now(),
          source: 'build',
        })

        // Clear from deduplication set after 10 seconds
        setTimeout(() => {
          recentBuildErrors.current.delete(errorKey)
        }, 10000)
      }
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className={`${className} flex bg-gray-50 dark:bg-[#1D1D1D]`}>
        {/* Left Side - Main Content */}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 mx-auto mb-6">
              <div className="w-full h-full border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
              Booting WebContainer...
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Installing dependencies and starting Vite dev server
            </p>
          </div>
        </div>

        {/* Right Side - Terminal Panel */}
        {showTerminal && (
          <div className="w-[500px] border-l border-gray-200 dark:border-gray-800 flex flex-col bg-white dark:bg-[#1D1D1D]">
            {/* Terminal Header */}
            <div className="h-10 bg-gray-100 dark:bg-[#0D0D0D] border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-4">
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-500"></div>
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                </div>
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Terminal</span>
              </div>
              <button
                onClick={() => setShowTerminal(false)}
                className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
              >
                Hide
              </button>
            </div>

            {/* Terminal Content */}
            <div className="flex-1 overflow-y-auto p-4 bg-black">
              <pre className="text-xs text-green-400 font-mono leading-relaxed whitespace-pre-wrap">
                {terminalOutput.length > 0 ? terminalOutput.join('\n') : 'Initializing WebContainer...'}
              </pre>
            </div>
          </div>
        )}

        {/* Show Terminal Button (when hidden) */}
        {!showTerminal && (
          <button
            onClick={() => setShowTerminal(true)}
            className="absolute top-4 right-4 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-white text-xs rounded-md transition-colors"
          >
            Show Terminal
          </button>
        )}
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className={`${className} flex flex-col bg-gray-50 dark:bg-[#1D1D1D]`}>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <svg className="w-12 h-12 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-sm text-red-600 dark:text-red-400 font-semibold mb-2">WebContainer Failed</p>
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-sm rounded-lg transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>

        {/* Terminal output */}
        <div className="border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setShowTerminal(!showTerminal)}
            className="w-full px-4 py-2 text-left text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#2A2A2A] transition-colors"
          >
            {showTerminal ? '▼' : '▶'} Terminal Output
          </button>
          {showTerminal && (
            <div className="p-4 bg-black max-h-48 overflow-y-auto">
              <pre className="text-xs text-green-400 font-mono">
                {terminalOutput.join('\n')}
              </pre>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Success state - show preview
  if (previewUrl) {
    return (
      <div className={`${className} flex flex-col`}>
        <PreviewFrame
          url={previewUrl}
          title={appName}
          className="flex-1"
          showControls={true}
          initialDevice="desktop"
          onError={onError}
        />

        {/* Terminal toggle */}
        <div className="border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setShowTerminal(!showTerminal)}
            className="w-full px-4 py-2 text-left text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#2A2A2A] transition-colors flex items-center justify-between"
          >
            <span>{showTerminal ? '▼' : '▶'} Terminal</span>
            <span className="text-xs text-gray-500">
              {terminalOutput.length} lines
            </span>
          </button>
          {showTerminal && (
            <div className="p-4 bg-black max-h-64 overflow-y-auto">
              <pre className="text-xs text-green-400 font-mono whitespace-pre-wrap">
                {terminalOutput.join('\n')}
              </pre>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Fallback
  return (
    <div className={`${className} flex items-center justify-center bg-gray-50 dark:bg-[#1D1D1D]`}>
      <p className="text-sm text-gray-500 dark:text-gray-400">No preview available</p>
    </div>
  )
}
