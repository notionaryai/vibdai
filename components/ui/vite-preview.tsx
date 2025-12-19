'use client'

import { useState, useEffect } from 'react'
import { PreviewFrame } from './preview-frame'
import { createSupabaseBrowser } from '@/app/lib/supabase'

/**
 * Props for VitePreview component
 */
interface VitePreviewProps {
  files: Record<string, string>
  appName: string
  className?: string
}

/**
 * VitePreview Component
 *
 * Creates a temporary preview server for generated Vite files
 * and displays the preview using the PreviewFrame component.
 *
 * @example
 * <VitePreview
 *   files={generatedFiles}
 *   appName="My App"
 *   className="w-full h-[600px]"
 * />
 */
export function VitePreview({ files, appName, className }: VitePreviewProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    createPreview()
  }, [files])

  async function createPreview() {
    try {
      setIsLoading(true)
      setError(null)

      // Get Supabase client
      const supabase = createSupabaseBrowser()

      console.log('[vite-preview] Creating preview with', Object.keys(files).length, 'files')

      // Call preview-server Edge Function
      const { data, error: invokeError } = await supabase.functions.invoke('preview-server', {
        body: { files }
      })

      if (invokeError) {
        throw new Error(`Failed to create preview: ${invokeError.message}`)
      }

      if (!data.success || !data.previewUrl) {
        throw new Error('Preview server did not return a valid URL')
      }

      console.log('[vite-preview] Preview created:', data.previewUrl)
      console.log('[vite-preview] Preview ID:', data.previewId)
      console.log('[vite-preview] Expires at:', new Date(data.expiresAt).toLocaleString())

      // Fix URL for local development (replace Docker hostname with localhost)
      let previewUrl = data.previewUrl
      if (previewUrl.includes('supabase_edge_runtime')) {
        previewUrl = previewUrl.replace(/http:\/\/[^:]+:(\d+)/, 'http://127.0.0.1:$1')
        console.log('[vite-preview] Rewritten URL:', previewUrl)
      }

      setPreviewUrl(previewUrl)
    } catch (err) {
      console.error('[vite-preview] Error creating preview:', err)
      setError(err instanceof Error ? err.message : 'Failed to create preview')
    } finally {
      setIsLoading(false)
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className={`${className} flex items-center justify-center bg-gray-50 dark:bg-[#1D1D1D]`}>
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4">
            <div className="w-full h-full border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Creating preview...</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            Setting up temporary preview server
          </p>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className={`${className} flex items-center justify-center bg-gray-50 dark:bg-[#1D1D1D]`}>
        <div className="text-center max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center">
            <svg className="w-12 h-12 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-sm text-red-600 dark:text-red-400 font-semibold mb-2">Preview Failed</p>
          <p className="text-xs text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button
            onClick={createPreview}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-sm rounded-lg transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  // Success state - show preview
  if (previewUrl) {
    return (
      <PreviewFrame
        url={previewUrl}
        title={appName}
        className={className}
        showControls={true}
        initialDevice="desktop"
      />
    )
  }

  // Fallback
  return (
    <div className={`${className} flex items-center justify-center bg-gray-50 dark:bg-[#1D1D1D]`}>
      <p className="text-sm text-gray-500 dark:text-gray-400">No preview available</p>
    </div>
  )
}
