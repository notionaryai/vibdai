import { useState, KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface ChatInputProps {
  onSubmit: (message: string) => void
  onStop?: () => void
  disabled?: boolean
  placeholder?: string
  showStopButton?: boolean
}

/**
 * ChatInput - Input field for chat messages
 * Features fancy focus states, auto-clear on submit, and optional stop button
 */
export function ChatInput({
  onSubmit,
  onStop,
  disabled = false,
  placeholder = 'Ask VIBD...',
  showStopButton = false
}: ChatInputProps) {
  const [value, setValue] = useState('')

  const handleSubmit = () => {
    if (value.trim() && !disabled) {
      onSubmit(value.trim())
      setValue('')
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="border-t border-gray-200 dark:border-[#2A2A2A] p-6 lg:p-4 xl:p-6">
      <div className="relative">
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full h-14 lg:h-12 xl:h-14 pl-6 lg:pl-4 xl:pl-6 pr-20 lg:pr-16 xl:pr-20 rounded-2xl border-0 bg-gray-100 dark:bg-[#181818] text-base lg:text-sm xl:text-base dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus-visible:bg-white dark:focus-visible:bg-[#1D1D1D] focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-[#F5D563] transition-all shadow-lg dark:shadow-xl"
        />

        {showStopButton && (
          <div className="absolute right-4 lg:right-3 xl:right-4 top-1/2 -translate-y-1/2">
            <Button
              onClick={onStop}
              size="sm"
              className="h-10 w-10 lg:h-8 lg:w-8 xl:h-10 xl:w-10 p-0 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-md hover:shadow-lg transition-all"
            >
              <div className="w-3 h-3 lg:w-2.5 lg:h-2.5 xl:w-3 xl:h-3 bg-white rounded-sm"></div>
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
