// VIBD Design System - Design Tokens
// Inspired by Bloom's clean, modern aesthetic

export const colors = {
  // Primary brand colors
  primary: {
    50: '#fff0f6',
    100: '#ffe3f1',
    200: '#ffb8db',
    300: '#ff8fab',
    400: '#ff4e8d',
    500: '#ff006e', // Main brand color
    600: '#e6006a',
    700: '#cc0066',
    800: '#990050',
    900: '#66003a',
  },

  // Neutral grays (Bloom-inspired)
  gray: {
    25: '#fefefe',
    50: '#f9fafb',
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827',
    950: '#030712',
  },

  // Semantic colors
  success: {
    50: '#f0fdf4',
    500: '#22c55e',
    600: '#16a34a',
  },

  warning: {
    50: '#fffbeb',
    500: '#f59e0b',
    600: '#d97706',
  },

  danger: {
    50: '#fef2f2',
    500: '#ef4444',
    600: '#dc2626',
  },

  // Special colors
  white: '#ffffff',
  black: '#000000',
} as const

// Dark theme colors based on VIBD brand
export const darkColors = {
  // Backgrounds (from specifications)
  background: {
    main: '#030303',      // Nearly black main background
    secondary: '#1D1D1D', // Dark gray panels
    tertiary: '#181818',  // Slightly lighter for cards
    elevated: '#0A0A0A',  // Elevated surfaces
    overlay: 'rgba(0, 0, 0, 0.8)', // For modals/overlays
  },

  // Text colors
  text: {
    primary: '#FFFFFF',   // White for main text
    secondary: '#808080', // Gray for secondary text
    tertiary: '#666666',  // Darker gray for muted text
    inverse: '#070707',   // For light backgrounds
  },

  // Accent colors (from image)
  accent: {
    primary: '#F5D563',   // Golden yellow (build, CTAs)
    pink: '#EC4899',      // Pink gradient start
    purple: '#9333EA',    // Purple gradient end
    bloom: '#FF006E',     // Maintain brand pink
  },

  // Semantic colors for dark mode
  semantic: {
    success: '#10B981',   // Green for positive values
    warning: '#F59E0B',   // Amber for warnings
    danger: '#EF4444',    // Red for errors
    info: '#3B82F6',      // Blue for info
  },

  // Borders for dark mode
  border: {
    subtle: '#2A2A2A',    // Very subtle borders
    default: '#3A3A3A',   // Default borders
    strong: '#4A4A4A',    // Stronger borders
  },

  // Component-specific dark colors
  components: {
    button: {
      primary: '#F5D563',
      primaryHover: '#F3CC42',
      secondary: '#2A2A2A',
      secondaryHover: '#3A3A3A',
    },
    input: {
      background: '#181818',
      border: '#3A3A3A',
      focusBorder: '#F5D563',
    },
    card: {
      background: '#1D1D1D',
      elevated: '#181818',
    },
  },
} as const

export const typography = {
  fontFamily: {
    sans: ['Geist', 'system-ui', 'sans-serif'],
    mono: ['Geist Mono', 'monospace'],
  },

  fontSize: {
    xs: ['0.75rem', { lineHeight: '1rem' }],
    sm: ['0.875rem', { lineHeight: '1.25rem' }],
    base: ['1rem', { lineHeight: '1.5rem' }],
    lg: ['1.125rem', { lineHeight: '1.75rem' }],
    xl: ['1.25rem', { lineHeight: '1.75rem' }],
    '2xl': ['1.5rem', { lineHeight: '2rem' }],
    '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
    '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
    '5xl': ['3rem', { lineHeight: '1' }],
  },

  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
} as const

export const spacing = {
  0: '0px',
  1: '0.25rem',
  2: '0.5rem',
  3: '0.75rem',
  4: '1rem',
  5: '1.25rem',
  6: '1.5rem',
  8: '2rem',
  10: '2.5rem',
  12: '3rem',
  16: '4rem',
  20: '5rem',
  24: '6rem',
} as const

export const borderRadius = {
  none: '0px',
  sm: '0.125rem',
  DEFAULT: '0.25rem',
  md: '0.375rem',
  lg: '0.5rem',
  xl: '0.75rem',
  '2xl': '1rem',
  '3xl': '1.5rem',
  full: '9999px',
} as const

export const boxShadow = {
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  DEFAULT: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  bloom: '0 8px 32px rgba(255, 0, 110, 0.3)', // Special bloom shadow
} as const

export const animation = {
  duration: {
    fast: '150ms',
    normal: '300ms',
    slow: '500ms',
  },

  easing: {
    ease: 'ease',
    'ease-in': 'ease-in',
    'ease-out': 'ease-out',
    'ease-in-out': 'ease-in-out',
  },
} as const

// Component-specific tokens
export const components = {
  button: {
    height: {
      sm: '2rem',
      md: '2.5rem',
      lg: '3rem',
    },
    padding: {
      sm: '0.5rem 0.75rem',
      md: '0.75rem 1rem',
      lg: '1rem 1.5rem',
    },
  },

  input: {
    height: {
      sm: '2rem',
      md: '2.5rem',
      lg: '3rem',
      xl: '4rem', // For large chat inputs
    },
  },

  sidebar: {
    width: '20rem', // 320px
    collapsedWidth: '0rem',
  },
} as const