'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Card } from './card'

export interface VibdCardProps extends Omit<React.ComponentProps<typeof Card>, 'children'> {
  variant?: 'default' | 'elevated' | 'bordered'
  padding?: 'none' | 'sm' | 'md' | 'lg'
  children?: React.ReactNode
}

export function VibdCard({
  className,
  variant = 'default',
  padding = 'md',
  children,
  ...props
}: VibdCardProps) {
  const variantClasses = {
    default: 'bg-white shadow-sm dark:bg-[#1D1D1D] dark:shadow-none dark:border dark:border-[#2A2A2A]',
    elevated: 'bg-white shadow-lg hover:shadow-xl transition-shadow dark:bg-[#181818] dark:shadow-none dark:border dark:border-[#3A3A3A]',
    bordered: 'bg-white border-2 border-gray-200 dark:bg-[#1D1D1D] dark:border-[#3A3A3A]'
  }

  const paddingClasses = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8'
  }

  return (
    <Card
      className={cn(
        'rounded-xl',
        variantClasses[variant],
        paddingClasses[padding],
        className
      )}
      {...props}
    >
      {children}
    </Card>
  )
}