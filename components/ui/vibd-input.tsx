'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Input } from './input'

export interface VibdInputProps extends Omit<React.ComponentProps<typeof Input>, 'size'> {
  variant?: 'default' | 'bloom' | 'ghost'
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

export function VibdInput({
  className,
  variant = 'default',
  size = 'md',
  ...props
}: VibdInputProps) {
  const variantClasses = {
    default: 'border-gray-200 focus:border-gray-900 focus:ring-gray-900 dark:bg-[#181818] dark:border-[#3A3A3A] dark:text-white dark:focus:border-[#F5D563] dark:focus:ring-[#F5D563]',
    bloom: 'border-pink-200 focus:border-pink-500 focus:ring-pink-500 dark:bg-[#181818] dark:border-pink-500 dark:focus:border-pink-400',
    ghost: 'border-transparent bg-gray-50 focus:bg-white focus:border-gray-200 dark:bg-[#0A0A0A] dark:focus:bg-[#181818] dark:focus:border-[#3A3A3A] dark:text-white'
  }

  const sizeClasses = {
    sm: 'h-8 px-3 py-1 text-sm',
    md: 'h-10 px-4 py-2',
    lg: 'h-12 px-4 py-3 text-lg',
    xl: 'h-14 px-6 py-4 text-xl'
  }

  return (
    <Input
      className={cn(
        'flex w-full rounded-lg border bg-white text-gray-900',
        'placeholder:text-gray-400',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'transition-colors',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    />
  )
}