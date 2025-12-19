import { ReactNode } from 'react'

interface ChatContainerProps {
  title?: string
  children: ReactNode
  className?: string
}

/**
 * ChatContainer - Reusable wrapper for chat interfaces
 * Provides consistent header styling and container layout
 */
export function ChatContainer({
  title = 'Chat',
  children,
  className = ''
}: ChatContainerProps) {
  return (
    <div className={`rounded-2xl shadow-lg dark:shadow-none bg-white dark:bg-[#181818] flex flex-col min-h-0 ${className}`}>
      {/* Chat Header */}
      <div className="h-16 lg:h-14 xl:h-16 bg-transparent border-b border-gray-200 dark:border-[#2A2A2A] flex items-center justify-between px-6 lg:px-4 xl:px-6 flex-shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-xl lg:text-lg xl:text-xl font-semibold text-gray-900 dark:text-white">{title}</h1>
        </div>
      </div>

      {/* Chat Content - children */}
      {children}
    </div>
  )
}
