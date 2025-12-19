'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const avatarVariants = cva(
  'relative flex shrink-0 overflow-hidden rounded-full',
  {
    variants: {
      size: {
        sm: 'h-8 w-8',
        md: 'h-10 w-10',
        lg: 'h-12 w-12',
        xl: 'h-16 w-16',
        '2xl': 'h-20 w-20',
      },
      variant: {
        default: 'bg-gray-100',
        bloom: 'bg-gradient-to-br from-pink-400 to-pink-600',
        success: 'bg-green-500',
        warning: 'bg-yellow-500',
        danger: 'bg-red-500',
      },
    },
    defaultVariants: {
      size: 'md',
      variant: 'default',
    },
  }
)

const avatarImageVariants = cva(
  'aspect-square h-full w-full object-cover'
)

const avatarFallbackVariants = cva(
  'flex h-full w-full items-center justify-center bg-gray-100 text-gray-600 font-medium',
  {
    variants: {
      size: {
        sm: 'text-xs',
        md: 'text-sm',
        lg: 'text-base',
        xl: 'text-lg',
        '2xl': 'text-xl',
      },
      variant: {
        default: 'bg-gray-100 text-gray-600',
        bloom: 'bg-gradient-to-br from-pink-400 to-pink-600 text-white',
        success: 'bg-green-500 text-white',
        warning: 'bg-yellow-500 text-white',
        danger: 'bg-red-500 text-white',
      },
    },
    defaultVariants: {
      size: 'md',
      variant: 'default',
    },
  }
)

export interface AvatarProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof avatarVariants> {}

const VibdAvatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ className, size, variant, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(avatarVariants({ size, variant, className }))}
      {...props}
    />
  )
)
VibdAvatar.displayName = 'VibdAvatar'

export type AvatarImageProps = React.ImgHTMLAttributes<HTMLImageElement>

const VibdAvatarImage = React.forwardRef<HTMLImageElement, AvatarImageProps>(
  ({ className, alt = '', ...props }, ref) => (
    <img
      ref={ref}
      className={cn(avatarImageVariants({ className }))}
      alt={alt}
      {...props}
    />
  )
)
VibdAvatarImage.displayName = 'VibdAvatarImage'

export interface AvatarFallbackProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof avatarFallbackVariants> {}

const VibdAvatarFallback = React.forwardRef<HTMLDivElement, AvatarFallbackProps>(
  ({ className, size, variant, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(avatarFallbackVariants({ size, variant, className }))}
      {...props}
    />
  )
)
VibdAvatarFallback.displayName = 'VibdAvatarFallback'

export {
  VibdAvatar,
  VibdAvatarImage,
  VibdAvatarFallback,
  avatarVariants,
}