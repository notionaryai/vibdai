'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

export interface ChatMessageProps {
  content: string
  isUser?: boolean
  className?: string
  timestamp?: Date
}

const ChatMessage = React.forwardRef<HTMLDivElement, ChatMessageProps>(
  ({ content, isUser = false, className, timestamp }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex w-full mb-4',
          isUser ? 'justify-end' : 'justify-start',
          className
        )}
      >
        <div
          className={cn(
            'max-w-[80%] px-4 py-3 rounded-2xl shadow-md',
            'transition-all duration-200 hover:shadow-lg',
            isUser
              ? 'bg-[#2A2A2A] dark:bg-[#F5D563] text-white dark:text-black rounded-br-md'
              : 'bg-gray-100 dark:bg-[#2A2A2A] text-gray-900 dark:text-white rounded-bl-md',
            'text-sm leading-relaxed'
          )}
        >
          <p className="whitespace-pre-wrap">{content}</p>
          {timestamp && (
            <p className={cn(
              'text-xs mt-2 opacity-70',
              isUser ? 'text-right' : 'text-left'
            )}>
              {timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
        </div>
      </div>
    )
  }
)
ChatMessage.displayName = 'ChatMessage'

export { ChatMessage }