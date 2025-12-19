'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button } from './button'
import {
  Download,
  GitFork,
  Rocket,
  Settings,
  MoreHorizontal,
} from 'lucide-react'

export interface ProjectToolbarProps {
  onDownload?: () => void | Promise<void>
  onFork?: () => void | Promise<void>
  onDeploy?: () => void
  onSettings?: () => void
  isDeploying?: boolean
  className?: string
}

const ProjectToolbar = React.forwardRef<HTMLDivElement, ProjectToolbarProps>(
  ({
    onDownload,
    onFork,
    onDeploy,
    onSettings,
    isDeploying = false,
    className,
  }, ref) => {
    const [showMore, setShowMore] = React.useState(false)
    const [isDownloading, setIsDownloading] = React.useState(false)
    const [isForking, setIsForking] = React.useState(false)

    const handleDownload = async () => {
      if (!onDownload || isDownloading) return

      setIsDownloading(true)
      try {
        await onDownload()
      } finally {
        setIsDownloading(false)
      }
    }

    const handleFork = async () => {
      if (!onFork || isForking) return

      setIsForking(true)
      try {
        await onFork()
      } finally {
        setIsForking(false)
      }
    }

    return (
      <div ref={ref} className={cn('flex items-center gap-2', className)}>
        {/* Export Controls */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDownload}
            disabled={isDownloading}
            title="Download code"
            className="gap-2"
          >
            <Download className={cn("h-4 w-4", isDownloading && "animate-bounce")} />
            {isDownloading ? 'Downloading...' : 'Download'}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleFork}
            disabled={isForking}
            title="Fork to GitHub"
            className="gap-2"
          >
            <GitFork className={cn("h-4 w-4", isForking && "animate-pulse")} />
            {isForking ? 'Forking...' : 'Fork'}
          </Button>
        </div>

        {/* Divider */}
        <div className="w-px h-6 bg-gray-300 dark:bg-[#2A2A2A]" />

        {/* Deploy Button */}
        <Button
          size="sm"
          onClick={onDeploy}
          disabled={isDeploying}
          className="gap-2 bg-[#FFDF7D] hover:bg-[#FFD700] text-black border-0 shadow-lg shadow-yellow-400/25"
        >
          <Rocket className="h-4 w-4" />
          {isDeploying ? 'Deploying...' : 'Deploy'}
        </Button>

        {/* More Options */}
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowMore(!showMore)}
            title="More options"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>

          {showMore && (
            <>
              {/* Backdrop */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowMore(false)}
              />

              {/* Dropdown Menu */}
              <div className="absolute right-0 top-full mt-2 z-20 w-48 bg-white dark:bg-[#1D1D1D] border border-gray-200 dark:border-[#2A2A2A] rounded-lg shadow-lg py-2">
                <button
                  onClick={() => {
                    onSettings?.()
                    setShowMore(false)
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#2A2A2A] flex items-center gap-3"
                >
                  <Settings className="h-4 w-4" />
                  Project Settings
                </button>

                <div className="border-t border-gray-100 dark:border-[#2A2A2A] my-2" />

                <button
                  onClick={() => {
                    console.log('View logs')
                    setShowMore(false)
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#2A2A2A]"
                >
                  View Logs
                </button>

                <button
                  onClick={() => {
                    console.log('Export to GitHub')
                    setShowMore(false)
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#2A2A2A]"
                >
                  Export to GitHub
                </button>

                <button
                  onClick={() => {
                    console.log('Environment Variables')
                    setShowMore(false)
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#2A2A2A]"
                >
                  Environment Variables
                </button>

                <div className="border-t border-gray-100 dark:border-[#2A2A2A] my-2" />

                <button
                  onClick={() => {
                    console.log('Delete project')
                    setShowMore(false)
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  Delete Project
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }
)
ProjectToolbar.displayName = 'ProjectToolbar'

export { ProjectToolbar }