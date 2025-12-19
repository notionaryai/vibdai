'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const bloomIconVariants = cva(
  'relative flex items-center justify-center',
  {
    variants: {
      size: {
        sm: 'w-8 h-8',
        md: 'w-12 h-12',
        lg: 'w-16 h-16',
        xl: 'w-20 h-20',
        '2xl': 'w-24 h-24',
      },
      variant: {
        primary: 'bg-gradient-to-br from-pink-400 to-pink-600',
        secondary: 'bg-gradient-to-br from-purple-400 to-purple-600',
        success: 'bg-gradient-to-br from-green-400 to-green-600',
        warning: 'bg-gradient-to-br from-yellow-400 to-yellow-600',
        danger: 'bg-gradient-to-br from-red-400 to-red-600',
      },
      rounded: {
        lg: 'rounded-lg',
        xl: 'rounded-xl',
        '2xl': 'rounded-2xl',
        full: 'rounded-full',
      },
      shadow: {
        none: '',
        sm: 'shadow-sm',
        md: 'shadow-md',
        lg: 'shadow-lg',
        bloom: 'shadow-[0_8px_32px_rgba(255,0,110,0.3)]',
      },
    },
    defaultVariants: {
      size: 'lg',
      variant: 'primary',
      rounded: '2xl',
      shadow: 'bloom',
    },
  }
)

const bloomGradientVariants = cva(
  'absolute inset-0 rounded-full opacity-60 blur-[60px]',
  {
    variants: {
      size: {
        sm: 'w-12 h-12',
        md: 'w-16 h-16',
        lg: 'w-20 h-20',
        xl: 'w-24 h-24',
        '2xl': 'w-28 h-28',
      },
      variant: {
        primary: 'bg-gradient-to-br from-pink-400 via-pink-500 to-pink-600',
        secondary: 'bg-gradient-to-br from-purple-400 via-purple-500 to-purple-600',
        success: 'bg-gradient-to-br from-green-400 via-green-500 to-green-600',
        warning: 'bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600',
        danger: 'bg-gradient-to-br from-red-400 via-red-500 to-red-600',
      },
    },
    defaultVariants: {
      size: 'lg',
      variant: 'primary',
    },
  }
)

export interface BloomIconProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof bloomIconVariants> {
  withGradient?: boolean
  children?: React.ReactNode
}

const BloomIcon = React.forwardRef<HTMLDivElement, BloomIconProps>(
  ({ className, size, variant, rounded, shadow, withGradient = true, children, ...props }, ref) => {
    return (
      <div className="relative flex items-center justify-center" ref={ref} {...props}>
        {withGradient && (
          <div className={cn(bloomGradientVariants({ size, variant }))} />
        )}
        <div
          className={cn(bloomIconVariants({ size, variant, rounded, shadow, className }))}
        >
          {children || (
            <div className="w-1/2 h-1/2 bg-white rounded-lg"></div>
          )}
        </div>
      </div>
    )
  }
)
BloomIcon.displayName = 'BloomIcon'

export { BloomIcon, bloomIconVariants }