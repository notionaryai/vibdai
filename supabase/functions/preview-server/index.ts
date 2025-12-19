/**
 * Preview Server Edge Function
 * Serves generated Vite files as a temporary preview
 *
 * POST /preview-server - Create preview, returns preview URL and ID
 * GET  /preview-server/:previewId/* - Serve files from preview
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { successResponse, errorResponse, corsPreflightResponse } from '../_shared/responses.ts'

/**
 * In-memory storage for preview files
 * Structure: Map<previewId, { files: Record<string, string>, expiresAt: number }>
 */
const previewStorage = new Map<string, { files: Record<string, string>; expiresAt: number }>()

/**
 * TTL for previews (15 minutes)
 */
const PREVIEW_TTL = 15 * 60 * 1000

/**
 * Generate unique preview ID
 */
function generatePreviewId(): string {
  return `preview-${Date.now()}-${Math.random().toString(36).substring(7)}`
}

/**
 * Get MIME type for file extension
 */
function getMimeType(filepath: string): string {
  const ext = filepath.split('.').pop()?.toLowerCase()

  const mimeTypes: Record<string, string> = {
    'html': 'text/html',
    'css': 'text/css',
    'js': 'application/javascript',
    'jsx': 'application/javascript',
    'ts': 'application/typescript',
    'tsx': 'application/typescript',
    'json': 'application/json',
    'svg': 'image/svg+xml',
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'gif': 'image/gif',
    'ico': 'image/x-icon',
    'woff': 'font/woff',
    'woff2': 'font/woff2',
    'ttf': 'font/ttf',
    'eot': 'application/vnd.ms-fontobject',
  }

  return mimeTypes[ext || ''] || 'text/plain'
}

/**
 * Clean up expired previews
 */
function cleanupExpiredPreviews() {
  const now = Date.now()
  for (const [previewId, preview] of previewStorage.entries()) {
    if (preview.expiresAt < now) {
      previewStorage.delete(previewId)
      console.log(`[preview-server] Cleaned up expired preview: ${previewId}`)
    }
  }
}

// Run cleanup every 5 minutes
setInterval(cleanupExpiredPreviews, 5 * 60 * 1000)

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return corsPreflightResponse()
  }

  const url = new URL(req.url)
  const pathname = url.pathname.replace('/preview-server', '')

  try {
    // POST - Create new preview
    if (req.method === 'POST' && pathname === '') {
      const body = await req.json()
      const { files } = body as { files: Record<string, string> }

      if (!files || typeof files !== 'object') {
        return errorResponse('files object is required', 400)
      }

      // Validate required files
      if (!files['index.html']) {
        return errorResponse('index.html is required', 400)
      }

      // Generate preview ID
      const previewId = generatePreviewId()
      const expiresAt = Date.now() + PREVIEW_TTL

      // Store files
      previewStorage.set(previewId, { files, expiresAt })

      console.log(`[preview-server] Created preview ${previewId} with ${Object.keys(files).length} files (expires in 15 min)`)

      // Return preview URL
      const baseUrl = url.origin
      const previewUrl = `${baseUrl}/functions/v1/preview-server/${previewId}/`

      return successResponse({
        success: true,
        previewId,
        previewUrl,
        expiresAt,
        fileCount: Object.keys(files).length
      })
    }

    // GET - Serve files from preview
    if (req.method === 'GET') {
      // Extract preview ID and file path
      const pathParts = pathname.split('/').filter(p => p)
      if (pathParts.length === 0) {
        return errorResponse('Preview ID required', 400)
      }

      const previewId = pathParts[0]
      let filePath = pathParts.slice(1).join('/')

      // Get preview from storage
      const preview = previewStorage.get(previewId)
      if (!preview) {
        return new Response('Preview not found or expired', {
          status: 404,
          headers: {
            'Content-Type': 'text/html',
            'Access-Control-Allow-Origin': '*',
          }
        })
      }

      // Check if preview expired
      if (preview.expiresAt < Date.now()) {
        previewStorage.delete(previewId)
        return new Response('Preview expired', {
          status: 410,
          headers: {
            'Content-Type': 'text/html',
            'Access-Control-Allow-Origin': '*',
          }
        })
      }

      // If no file path or requesting root, serve index.html
      if (!filePath || filePath === '') {
        filePath = 'index.html'
      }

      // Try to find the file
      let fileContent = preview.files[filePath]

      // If file not found and it's not a static asset, serve index.html for SPA routing
      if (!fileContent && !filePath.includes('.')) {
        fileContent = preview.files['index.html']
        filePath = 'index.html'
      }

      if (!fileContent) {
        return new Response('File not found in preview', {
          status: 404,
          headers: {
            'Content-Type': 'text/html',
            'Access-Control-Allow-Origin': '*',
          }
        })
      }

      // Serve the file
      const mimeType = getMimeType(filePath)
      return new Response(fileContent, {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'X-Preview-ID': previewId,
          'X-File-Path': filePath,
        }
      })
    }

    // DELETE - Remove preview (optional, for cleanup)
    if (req.method === 'DELETE') {
      const pathParts = pathname.split('/').filter(p => p)
      if (pathParts.length === 0) {
        return errorResponse('Preview ID required', 400)
      }

      const previewId = pathParts[0]
      const deleted = previewStorage.delete(previewId)

      if (deleted) {
        console.log(`[preview-server] Deleted preview: ${previewId}`)
        return successResponse({ success: true, message: 'Preview deleted' })
      } else {
        return errorResponse('Preview not found', 404)
      }
    }

    return errorResponse('Method not allowed', 405)

  } catch (error) {
    console.error('[preview-server] Error:', error)
    return errorResponse(
      error instanceof Error ? error.message : 'Unknown error',
      500
    )
  }
})
