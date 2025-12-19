/**
 * WebContainer Manager - Application-Level Singleton
 *
 * Manages a single WebContainer instance that lives outside React's component lifecycle.
 * This prevents the "Only a single WebContainer instance can be booted" error by ensuring:
 * 1. WebContainer is booted exactly once per page load
 * 2. Instance survives all component mount/unmount cycles
 * 3. Files are updated via mount() without rebooting
 * 4. Teardown only happens on page unload
 *
 * Based on Bolt.new and StackBlitz's implementation pattern.
 */

import { WebContainer } from '@webcontainer/api'
import { injectErrorDetection } from './utils/error-detection-script'

type ServerReadyCallback = (port: number, url: string) => void
type OutputCallback = (data: string) => void

export class WebContainerManager {
  private static instance: WebContainer | null = null
  private static bootPromise: Promise<WebContainer> | null = null
  private static isBooting: boolean = false
  private static serverReadyCallbacks: Set<ServerReadyCallback> = new Set()
  private static outputCallbacks: Set<OutputCallback> = new Set()

  /**
   * Get or create the WebContainer instance
   * Ensures only one boot() call happens globally
   */
  static async getInstance(): Promise<WebContainer> {
    // If already booted, return immediately
    if (this.instance) {
      console.log('[WebContainerManager] Returning existing instance')
      return this.instance
    }

    // If currently booting, wait for boot to complete
    if (this.isBooting && this.bootPromise) {
      console.log('[WebContainerManager] Boot in progress, waiting...')
      return this.bootPromise
    }

    // Start booting
    console.log('[WebContainerManager] 🚀 Booting WebContainer (first time)...')
    this.isBooting = true

    this.bootPromise = this.bootWebContainer()

    try {
      this.instance = await this.bootPromise
      console.log('[WebContainerManager] ✅ WebContainer booted successfully')
      return this.instance
    } finally {
      this.isBooting = false
    }
  }

  /**
   * Boot WebContainer and set up event listeners
   */
  private static async bootWebContainer(): Promise<WebContainer> {
    const container = await WebContainer.boot()

    // Set up server-ready listener
    container.on('server-ready', (port, url) => {
      console.log('[WebContainerManager] Server ready on port', port, 'URL:', url)

      // Notify all registered callbacks
      this.serverReadyCallbacks.forEach(callback => {
        callback(port, url)
      })
    })

    // Set up page unload handler (teardown only on page close)
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        console.log('[WebContainerManager] Page unloading, tearing down...')
        this.teardown()
      })
    }

    return container
  }

  /**
   * Update files in the WebContainer without rebooting
   * This is safe to call multiple times
   *
   * @deprecated Use updateFilesSelective for better performance on updates
   */
  static async updateFiles(files: Record<string, string>): Promise<void> {
    const container = await this.getInstance()

    console.log('[WebContainerManager] Updating files (bulk mount)...')

    // Inject error detection script into index.html
    const filesWithErrorDetection = { ...files }
    if (filesWithErrorDetection['index.html']) {
      console.log('[WebContainerManager] Injecting error detection script into index.html')
      filesWithErrorDetection['index.html'] = injectErrorDetection(filesWithErrorDetection['index.html'])
    }

    // Convert flat files to WebContainer filesystem structure
    const fileTree = this.convertToFileTree(filesWithErrorDetection)

    // Validation: Check for package.json at root level
    const hasPackageJson = fileTree.hasOwnProperty('package.json')
    const rootFiles = Object.keys(fileTree).filter(key => fileTree[key].file)

    console.log('[WebContainerManager] File tree validation:')
    console.log('  - Root level files:', rootFiles.join(', '))
    console.log('  - Has package.json at root:', hasPackageJson)
    console.log('  - Root directories:', Object.keys(fileTree).filter(key => fileTree[key].directory).join(', '))

    if (!hasPackageJson) {
      console.warn('[WebContainerManager] ⚠️ WARNING: package.json not found at root level!')
      console.warn('[WebContainerManager] This will cause npm install to fail.')
      console.warn('[WebContainerManager] All file paths:', Object.keys(files))
    }

    await container.mount(fileTree)

    console.log(`[WebContainerManager] Mounted ${Object.keys(files).length} files`)
  }

  /**
   * Selectively update only changed files using fs.writeFile
   * This is much more efficient for iterative updates as it:
   * - Only writes files that actually changed
   * - Preserves Vite HMR (Hot Module Replacement)
   * - Avoids triggering full rebuilds
   *
   * Based on Bolt.new's approach and WebContainer API best practices.
   *
   * @param allFiles - Complete file tree (for context)
   * @param changedFiles - List of file paths that actually changed
   */
  static async updateFilesSelective(
    allFiles: Record<string, string>,
    changedFiles: string[]
  ): Promise<void> {
    const container = await this.getInstance()

    if (changedFiles.length === 0) {
      console.log('[WebContainerManager] No files changed, skipping update')
      return
    }

    console.log(`[WebContainerManager] 📝 Selective update: ${changedFiles.length} changed files`)
    console.log('[WebContainerManager] Changed:', changedFiles.join(', '))

    // Write each changed file individually using fs.writeFile
    for (const filePath of changedFiles) {
      let content = allFiles[filePath]

      if (!content) {
        console.warn(`[WebContainerManager] ⚠️ File ${filePath} marked as changed but not in allFiles`)
        continue
      }

      // Inject error detection script into index.html if it's being updated
      if (filePath === 'index.html') {
        console.log('[WebContainerManager] Injecting error detection script into index.html (selective update)')
        content = injectErrorDetection(content)
      }

      // Normalize path (remove leading ./ or /)
      const normalizedPath = filePath.replace(/^[./]+/, '')

      try {
        // Ensure parent directories exist
        const pathParts = normalizedPath.split('/')
        if (pathParts.length > 1) {
          const dirPath = pathParts.slice(0, -1).join('/')
          await container.fs.mkdir(dirPath, { recursive: true })
        }

        // Write the file
        await container.fs.writeFile(normalizedPath, content)
        console.log(`  ✅ ${normalizedPath}`)
      } catch (err) {
        console.error(`  ❌ Failed to write ${normalizedPath}:`, err)
        throw err
      }
    }

    console.log(`[WebContainerManager] ✅ Selective update complete: ${changedFiles.length} files written`)
  }

  /**
   * Clean npm cache to prevent EEXIST errors
   * This fixes the npm parallel fetch race condition issue
   */
  static async cleanNpmCache(): Promise<void> {
    const container = await this.getInstance()

    console.log('[WebContainerManager] Cleaning npm cache...')

    try {
      const cleanProcess = await container.spawn('npm', ['cache', 'clean', '--force'], {
        cwd: '/'  // Run in root directory
      })

      cleanProcess.output.pipeTo(
        new WritableStream({
          write(data) {
            const output = data.trim()
            if (output) {
              console.log('[npm cache]', output)
            }
          }
        })
      )

      const exitCode = await cleanProcess.exit

      if (exitCode === 0) {
        console.log('[WebContainerManager] npm cache cleaned successfully')
      } else {
        console.warn('[WebContainerManager] npm cache clean completed with code:', exitCode)
      }
    } catch (err) {
      console.warn('[WebContainerManager] Cache clean error (non-fatal):', err)
    }
  }

  /**
   * Run npm install with output capture and retry logic
   * Uses --maxsockets=1 to prevent race conditions in npm's parallel fetching
   * If install fails, automatically cleans cache and retries once
   */
  static async npmInstall(): Promise<number> {
    const container = await this.getInstance()

    // First attempt with reduced parallelism to prevent race conditions
    console.log('[WebContainerManager] Running npm install (maxsockets=1 to prevent race conditions)...')
    const installProcess = await container.spawn('npm', ['install', '--maxsockets=1'], {
      cwd: '/'  // CRITICAL: Run in root directory where package.json is mounted
    })

    // Capture npm install output for debugging
    installProcess.output.pipeTo(
      new WritableStream({
        write(data) {
          const output = data.trim()
          if (output) {
            console.log('[npm]', output)
          }
        }
      })
    )

    const exitCode = await installProcess.exit

    if (exitCode === 0) {
      console.log('[WebContainerManager] npm install completed successfully')
      return exitCode
    }

    // First attempt failed - try recovery
    console.warn('[WebContainerManager] npm install failed with exit code:', exitCode)
    console.log('[WebContainerManager] Attempting recovery: cleaning cache and retrying...')

    // Clean cache before retry
    await this.cleanNpmCache()

    // Retry npm install
    console.log('[WebContainerManager] Retrying npm install...')
    const retryProcess = await container.spawn('npm', ['install', '--maxsockets=1'], {
      cwd: '/'  // CRITICAL: Run in root directory where package.json is mounted
    })

    retryProcess.output.pipeTo(
      new WritableStream({
        write(data) {
          const output = data.trim()
          if (output) {
            console.log('[npm retry]', output)
          }
        }
      })
    )

    const retryExitCode = await retryProcess.exit

    if (retryExitCode === 0) {
      console.log('[WebContainerManager] npm install retry succeeded')
    } else {
      console.error('[WebContainerManager] npm install retry failed with exit code:', retryExitCode)
    }

    return retryExitCode
  }

  /**
   * Start Vite dev server
   */
  static async startDevServer(onOutput?: OutputCallback): Promise<void> {
    const container = await this.getInstance()

    console.log('[WebContainerManager] Starting Vite dev server...')
    const devProcess = await container.spawn('npm', ['run', 'dev'], {
      cwd: '/'  // CRITICAL: Run in root directory where package.json is mounted
    })

    // Capture dev server output
    if (onOutput) {
      devProcess.output.pipeTo(
        new WritableStream({
          write(data) {
            const output = data.trim()
            if (output) {
              onOutput(output)
            }
          }
        })
      )
    }
  }

  /**
   * Register a callback for server-ready events
   */
  static onServerReady(callback: ServerReadyCallback): () => void {
    this.serverReadyCallbacks.add(callback)

    // Return unsubscribe function
    return () => {
      this.serverReadyCallbacks.delete(callback)
    }
  }

  /**
   * Convert flat files to WebContainer filesystem structure
   * Normalizes paths to prevent leading slashes/dots from creating malformed trees
   */
  private static convertToFileTree(files: Record<string, string>): any {
    const tree: any = {}

    for (let [path, content] of Object.entries(files)) {
      // Normalize path: remove leading ./ or / to ensure proper tree structure
      path = path.replace(/^[./]+/, '')

      const parts = path.split('/')
      let current = tree

      for (let i = 0; i < parts.length; i++) {
        const part = parts[i]

        if (i === parts.length - 1) {
          // Leaf node (file)
          current[part] = {
            file: {
              contents: content
            }
          }
        } else {
          // Directory node
          if (!current[part]) {
            current[part] = { directory: {} }
          }
          current = current[part].directory
        }
      }
    }

    return tree
  }

  /**
   * Teardown the WebContainer instance
   * Only called on page unload, NOT on component unmount
   */
  static teardown(): void {
    if (this.instance) {
      console.log('[WebContainerManager] Tearing down WebContainer...')
      try {
        this.instance.teardown()
        this.instance = null
        this.bootPromise = null
        this.isBooting = false
        this.serverReadyCallbacks.clear()
        this.outputCallbacks.clear()
        console.log('[WebContainerManager] Teardown complete')
      } catch (err) {
        console.error('[WebContainerManager] Error during teardown:', err)
      }
    }
  }

  /**
   * Reset the manager (for testing purposes only)
   */
  static reset(): void {
    this.teardown()
  }
}
