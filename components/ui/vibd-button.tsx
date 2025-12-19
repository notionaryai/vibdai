'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button } from './button'

export interface VibdButtonProps extends Omit<React.ComponentProps<typeof Button>, 'variant' | 'size'> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'bloom' | 'destructive' | 'link'
  size?: 'sm' | 'md' | 'lg' | 'icon-sm' | 'icon' | 'icon-lg'
  rounded?: 'default' | 'full'
  children?: React.ReactNode
}

export function VibdButton({
  className,
  variant = 'primary',
  size = 'md',
  rounded = 'default',
  children,
  ...props
}: VibdButtonProps) {
  const variantClasses = {
    primary: 'bg-black text-white hover:bg-gray-800 active:bg-gray-900 dark:bg-[#F5D563] dark:text-black dark:hover:bg-[#F3CC42] dark:active:bg-[#F1B625]',
    secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-[#2A2A2A] dark:text-white dark:hover:bg-[#3A3A3A]',
    ghost: 'bg-transparent hover:bg-gray-100 text-gray-700 dark:text-[#808080] dark:hover:bg-[#181818]',
    bloom: 'bg-pink-500 text-white hover:bg-pink-600 active:bg-pink-700 dark:bg-pink-500 dark:hover:bg-pink-600',
    destructive: 'bg-red-500 text-white hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700',
    link: 'bg-transparent underline-offset-4 hover:underline text-gray-700 dark:text-[#808080]'
  }

  const sizeClasses = {
    sm: 'h-8 px-3 text-sm',
    md: 'h-10 px-4 py-2',
    lg: 'h-12 px-6 text-lg',
    'icon-sm': 'h-8 w-8 p-0',
    icon: 'h-10 w-10 p-0',
    'icon-lg': 'h-12 w-12 p-0'
  }

  const roundedClasses = {
    default: 'rounded-lg',
    full: 'rounded-full'
  }

  return (
    <Button
      className={cn(
        'inline-flex items-center justify-center font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500',
        'disabled:pointer-events-none disabled:opacity-50',
        variantClasses[variant],
        sizeClasses[size],
        roundedClasses[rounded],
        className
      )}
      {...props}
    >
      {children}
    </Button>
  )
}