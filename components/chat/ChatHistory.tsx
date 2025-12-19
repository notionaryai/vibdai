import { useEffect, useRef } from 'react'
import { ChatMessage } from './ChatMessage'
import { TypingIndicator } from './TypingIndicator'
import type { ChatMessage as ChatMessageType } from './types'

interface ChatHistoryProps {
  messages: ChatMessageType[]
  autoScroll?: boolean
  emptyMessage?: string
  isTyping?: boolean
}

/**
 * ChatHistory - Scrollable list of chat messages
 * Renders all messages with proper spacing and optional auto-scroll
 */
export function ChatHistory({
  messages,
  autoScroll = true,
  emptyMessage = 'No messages yet. Start a conversation!',
  isTyping = false
}: ChatHistoryProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new messages arrive or typing indicator appears
  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isTyping, autoScroll])

  return (
    <div ref={scrollRef} className="flex-1 overflow-auto">
      <div className="p-6 lg:p-4 xl:p-6">
        {messages.length === 0 && !isTyping ? (
          <div className="text-center text-gray-500 dark:text-gray-400 py-8">
            {emptyMessage}
          </div>
        ) : (
          <div className="space-y-6 lg:space-y-4 xl:space-y-6">
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
            {isTyping && <TypingIndicator />}
          </div>
        )}
      </div>
    </div>
  )
}
