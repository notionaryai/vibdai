'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button } from './button'
import {
  RefreshCw,
  ExternalLink,
  Smartphone,
  Monitor,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Home,
  Lock,
} from 'lucide-react'

export interface RuntimeError {
  message: string
  stack?: string
  file?: string
  line?: number
  column?: number
  timestamp: number
  source?: 'runtime' | 'build' // Error source: runtime (browser) or build (Vite/esbuild)
}

export interface PreviewFrameProps {
  url?: string
  srcdoc?: string
  title?: string
  isLoading?: boolean
  showControls?: boolean
  initialDevice?: 'mobile' | 'desktop'
  className?: string
  onError?: (error: RuntimeError) => void
}

type DeviceType = 'mobile' | 'desktop'

const deviceDimensions = {
  mobile: { width: 375, height: 667 },
  desktop: { width: 1200, height: 800 },
}

const PreviewFrame = React.forwardRef<HTMLDivElement, PreviewFrameProps>(
  ({
    url,
    srcdoc,
    title = 'Preview',
    isLoading = false,
    showControls = true,
    initialDevice = 'desktop',
    className,
    onError,
  }, ref) => {
    const [device, setDevice] = React.useState<DeviceType>(initialDevice)
    const [currentUrl, setCurrentUrl] = React.useState(url || 'Generated App')
    const [loadingProgress, setLoadingProgress] = React.useState(0)
    const [canGoBack, setCanGoBack] = React.useState(false)
    const [canGoForward, setCanGoForward] = React.useState(false)
    const iframeRef = React.useRef<HTMLIFrameElement>(null)

    // Simulate loading progress
    React.useEffect(() => {
      if (isLoading) {
        setLoadingProgress(0)
        const interval = setInterval(() => {
          setLoadingProgress((prev) => {
            if (prev >= 90) {
              clearInterval(interval)
              return prev
            }
            return prev + Math.random() * 15
          })
        }, 200)

        return () => clearInterval(interval)
      } else {
        setLoadingProgress(100)
      }
    }, [isLoading])

    // Listen for runtime errors from iframe
    React.useEffect(() => {
      const handleMessage = (event: MessageEvent) => {
        console.log('[PreviewFrame] Received postMessage from:', event.origin, 'Type:', event.data?.type)

        // Accept messages from WebContainer iframe
        // WebContainer uses multiple domain patterns:
        // - *.webcontainer.io (standard production)
        // - *.webcontainer-api.io (API domain - includes local-corp and local-credentialless variants)
        // - *.stackblitz.io (parent domain)
        const isWebContainer =
          event.origin.endsWith('.webcontainer.io') ||
          event.origin.endsWith('.webcontainer-api.io') ||
          event.origin.endsWith('.stackblitz.io') ||
          event.origin === window.location.origin

        if (!isWebContainer) {
          // Ignore messages from unknown origins
          console.log('[PreviewFrame] Rejected message from unknown origin:', event.origin)
          return
        }

        const { type, error } = event.data

        if (type === 'RUNTIME_ERROR' && error && onError) {
          console.log('[PreviewFrame] Runtime error detected from', event.origin, ':', error)
          onError({
            message: error.message || 'Unknown error',
            stack: error.stack,
            file: error.file,
            line: error.line,
            column: error.column,
            timestamp: Date.now(),
            source: 'runtime',
          })
        } else if (type === 'PROMISE_REJECTION' && error && onError) {
          console.log('[PreviewFrame] Unhandled promise rejection detected from', event.origin, ':', error)
          onError({
            message: error.reason || 'Unhandled promise rejection',
            stack: error.stack,
            timestamp: Date.now(),
            source: 'runtime',
          })
        }
      }

      console.log('[PreviewFrame] Setting up message listener. onError callback:', !!onError)
      window.addEventListener('message', handleMessage)
      return () => {
        console.log('[PreviewFrame] Removing message listener')
        window.removeEventListener('message', handleMessage)
      }
    }, [onError])

    const handleRefresh = () => {
      if (iframeRef.current) {
        iframeRef.current.src = iframeRef.current.src
      }
    }

    const handleOpenExternal = () => {
      if (url && !srcdoc) {
        window.open(currentUrl, '_blank')
      }
    }

    const getDeviceStyles = () => {
      const { width, height } = deviceDimensions[device]

      if (device === 'mobile') {
        return {
          maxWidth: `${width}px`,
          aspectRatio: `${width}/${height}`,
          margin: '0 auto',
        }
      }


      return {
        width: '100%',
        height: '100%',
      }
    }

    const getBrowserFrame = () => (
      <>
        {/* Browser Header */}
        <div className="h-12 bg-gray-100 dark:bg-[#2A2A2A] border-b border-gray-300 dark:border-[#3A3A3A] flex items-center px-4 gap-3 flex-shrink-0">
          {/* Traffic Lights */}
          <div className="flex gap-2">
            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              disabled={!canGoBack}
              className="h-7 w-7"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={!canGoForward}
              className="h-7 w-7"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleRefresh}
              className="h-7 w-7"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>

          {/* URL Bar */}
          <div className="flex-1 flex items-center">
            <div className="flex-1 max-w-md mx-auto">
              <div className="flex items-center bg-white dark:bg-[#181818] border border-gray-300 dark:border-[#3A3A3A] rounded-lg px-3 py-1.5 text-sm">
                <Lock className="h-3 w-3 text-green-600 mr-2" />
                <span className="text-gray-700 dark:text-gray-300 truncate">{currentUrl}</span>
              </div>
            </div>
          </div>

          {/* External Link */}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleOpenExternal}
            className="h-7 w-7"
          >
            <ExternalLink className="h-4 w-4" />
          </Button>
        </div>

        {/* Loading Bar */}
        {isLoading && (
          <div className="h-1 bg-gray-200">
            <div
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ width: `${loadingProgress}%` }}
            />
          </div>
        )}
      </>
    )

    const getPreviewContent = () => {
      if (isLoading) {
        return (
          <div className="flex-1 flex flex-col items-center justify-center bg-white dark:bg-[#1D1D1D] p-8">
            <div className="w-16 h-16 bg-gray-200 dark:bg-[#2A2A2A] rounded-2xl flex items-center justify-center mb-4 animate-pulse">
              <div className="w-8 h-8 bg-gray-300 dark:bg-[#3A3A3A] rounded-lg"></div>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {title} is loading...
            </h3>
            <p className="text-gray-500 dark:text-gray-400 text-center max-w-sm">
              Your app is being built. This usually takes a few seconds.
            </p>
            <div className="w-full max-w-xs mt-6">
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-pink-500 transition-all duration-300"
                  style={{ width: `${loadingProgress}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-2">
                {Math.round(loadingProgress)}% complete
              </p>
            </div>
          </div>
        )
      }

      return (
        <iframe
          ref={iframeRef}
          src={srcdoc ? undefined : currentUrl}
          srcDoc={srcdoc}
          title={title}
          className="w-full h-full border-0"
          sandbox={srcdoc
            ? "allow-scripts allow-forms allow-clipboard-write"
            : "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"}
          loading="lazy"
        />
      )
    }

    return (
      <div ref={ref} className={cn('flex flex-col h-full', className)}>
        {/* Device Controls */}
        {showControls && (
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1D1D1D]">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Device:</span>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDevice('mobile')}
                  className={`gap-2 ${device === 'mobile' ? 'bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-[#2A2A2A] dark:hover:text-white'}`}
                >
                  <Smartphone className="h-4 w-4" />
                  Mobile
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDevice('desktop')}
                  className={`gap-2 ${device === 'desktop' ? 'bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-[#2A2A2A] dark:hover:text-white'}`}
                >
                  <Monitor className="h-4 w-4" />
                  Desktop
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {deviceDimensions[device].width} × {deviceDimensions[device].height}
              </span>
            </div>
          </div>
        )}

        {/* Preview Container */}
        <div className="flex-1 p-4 overflow-auto bg-gray-50 dark:bg-[#1D1D1D]">
          <div
            className="mx-auto bg-white rounded-lg border border-gray-300 overflow-hidden shadow-lg flex flex-col"
            style={getDeviceStyles()}
          >
            {getBrowserFrame()}
            <div className="flex-1 overflow-hidden">
              {getPreviewContent()}
            </div>
          </div>
        </div>
      </div>
    )
  }
)
PreviewFrame.displayName = 'PreviewFrame'

export { PreviewFrame }