'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button } from './button'
import { Input } from './input'
import { Paperclip, Send } from 'lucide-react'

export interface ChatInputProps {
  value?: string
  onChange?: (value: string) => void
  onSubmit?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  allowAttachments?: boolean
}

const ChatInput = React.forwardRef<HTMLDivElement, ChatInputProps>(
  ({
    value = '',
    onChange,
    onSubmit,
    placeholder = 'Ask VIBD...',
    disabled = false,
    className,
    allowAttachments = true,
    ...props
  }, ref) => {
    const [internalValue, setInternalValue] = React.useState(value)

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value
      setInternalValue(newValue)
      onChange?.(newValue)
    }

    const handleSubmit = () => {
      if (internalValue.trim() && !disabled) {
        onSubmit?.(internalValue.trim())
        setInternalValue('')
      }
    }

    const handleKeyPress = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSubmit()
      }
    }

    return (
      <div
        ref={ref}
        className={cn('relative w-full', className)}
        {...props}
      >
        <Input
          value={internalValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyPress}
          placeholder={placeholder}
          disabled={disabled}
          className="pr-20 pl-14 bg-gray-100 dark:bg-[#181818] border-0 focus-visible:bg-white dark:focus-visible:bg-[#2A2A2A] focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-[#F5D563] transition-all h-16 text-lg rounded-2xl shadow-lg dark:shadow-xl text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500"
        />

        {/* Left side controls */}
        <div className="absolute left-6 top-1/2 -translate-y-1/2 flex items-center gap-2">
          {allowAttachments && (
            <Button
              variant="ghost"
              size="sm"
              className="hover:bg-transparent h-8 w-8 p-0"
              disabled={disabled}
            >
              <Paperclip className="h-4 w-4 text-gray-400 dark:text-gray-500" />
            </Button>
          )}
        </div>

        {/* Right side submit button */}
        <div className="absolute right-4 top-1/2 -translate-y-1/2">
          <Button
            onClick={handleSubmit}
            disabled={!internalValue.trim() || disabled}
            size="icon"
            className="bg-[#FFDF7D] hover:bg-[#FFD700] text-black disabled:bg-gray-200 dark:disabled:bg-[#2A2A2A] disabled:text-gray-400 rounded-full h-10 w-10 shadow-md hover:shadow-lg transition-all"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    )
  }
)
ChatInput.displayName = 'ChatInput'

export { ChatInput }