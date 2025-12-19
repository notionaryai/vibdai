// Design System Exports
// Single entry point for the entire VIBD design system

// Design Tokens
export * from './tokens'
export { default as theme } from './theme'
export type { Theme } from './theme'

// Import for internal use
import { colors, spacing, typography } from './tokens'

// Core UI Components (Keeping)
export { BloomIcon, bloomIconVariants } from '@/components/ui/bloom-icon'

export { ChatInput } from '@/components/ui/chat-input'
export type { ChatInputProps } from '@/components/ui/chat-input'

export { CodeEditor } from '@/components/ui/code-editor'
export type { CodeFile, CodeEditorProps } from '@/components/ui/code-editor'

export { PreviewFrame } from '@/components/ui/preview-frame'
export type { PreviewFrameProps } from '@/components/ui/preview-frame'

export { ProjectToolbar } from '@/components/ui/project-toolbar'
export type { ProjectToolbarProps } from '@/components/ui/project-toolbar'

export { FileExplorer } from '@/components/ui/file-explorer'
export type { FileNode, FileExplorerProps } from '@/components/ui/file-explorer'

// Enhanced Components (Keeping but not actively used)
export {
  VibdAvatar,
  VibdAvatarImage,
  VibdAvatarFallback,
  avatarVariants,
} from '@/components/ui/vibd-avatar'

export { VibdBadge, badgeVariants } from '@/components/ui/vibd-badge'

// Utility function for consistent component styling
export const createComponentVariants = (baseStyles: string, variants: Record<string, unknown>) => {
  return (variant: string, additionalClasses?: string) => {
    const variantStyles = variants[variant] || ''
    return `${baseStyles} ${variantStyles} ${additionalClasses || ''}`.trim()
  }
}

// Design system utilities
export const designSystem = {
  // Color utilities
  color: {
    primary: (shade: keyof typeof colors.primary = 500) => colors.primary[shade],
    gray: (shade: keyof typeof colors.gray = 500) => colors.gray[shade],
    success: (shade: keyof typeof colors.success = 500) => colors.success[shade],
    warning: (shade: keyof typeof colors.warning = 500) => colors.warning[shade],
    danger: (shade: keyof typeof colors.danger = 500) => colors.danger[shade],
  },

  // Spacing utilities
  spacing: (size: keyof typeof spacing) => spacing[size],

  // Typography utilities
  text: {
    size: (size: keyof typeof typography.fontSize) => typography.fontSize[size],
    weight: (weight: keyof typeof typography.fontWeight) => typography.fontWeight[weight],
  },

  // Component presets
  presets: {
    bloomButton: 'bg-gradient-to-r from-pink-500 to-pink-600 text-white hover:from-pink-600 hover:to-pink-700 shadow-lg shadow-pink-500/25 rounded-lg px-4 py-2 font-medium transition-all',
    ghostButton: 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 rounded-lg px-4 py-2 font-medium transition-all',
    chatInput: 'w-full h-16 px-6 rounded-2xl border-0 bg-gray-100 text-lg placeholder:text-gray-400 focus:ring-2 focus:ring-black focus:bg-white transition-all',
    bloomIcon: 'bg-gradient-to-br from-pink-500 to-pink-600 rounded-2xl shadow-[0_8px_32px_rgba(255,0,110,0.3)]',
  },
} as const

export type DesignSystem = typeof designSystem