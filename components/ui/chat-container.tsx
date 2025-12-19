'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

export interface ChatContainerProps {
  children: React.ReactNode
  className?: string
  title?: string
}

const ChatContainer = React.forwardRef<HTMLDivElement, ChatContainerProps>(
  ({ children, className, title }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col h-full bg-white dark:bg-[#1D1D1D]',
          'rounded-xl shadow-xl dark:shadow-2xl',
          'border border-gray-200 dark:border-[#2A2A2A]',
          'overflow-hidden',
          className
        )}
      >
        {title && (
          <div className="px-6 py-4 border-b border-gray-200 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#181818]">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {title}
            </h2>
          </div>
        )}

        {/* Chat Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {children}
        </div>
      </div>
    )
  }
)
ChatContainer.displayName = 'ChatContainer'

export { ChatContainer }