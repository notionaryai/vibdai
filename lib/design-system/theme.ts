import { colors, typography, spacing, borderRadius, boxShadow } from './tokens'

export const theme = {
  colors,
  typography,
  spacing,
  borderRadius,
  boxShadow,

  // Component-specific theme values
  components: {
    sidebar: {
      width: '20rem',
      collapsedWidth: '0rem',
      backgroundColor: colors.white,
      borderColor: colors.gray[200],
    },

    header: {
      height: '4rem',
      backgroundColor: colors.white,
      borderColor: colors.gray[200],
    },

    button: {
      primary: {
        backgroundColor: colors.black,
        color: colors.white,
        hoverBackgroundColor: colors.gray[800],
      },
      bloom: {
        background: 'linear-gradient(to right, #ff006e, #ff4e8d)',
        color: colors.white,
        shadow: boxShadow.bloom,
      },
    },

    input: {
      chat: {
        height: '4rem',
        borderRadius: borderRadius['2xl'],
        backgroundColor: colors.gray[100],
        focusBackgroundColor: colors.white,
      },
    },

    bloomIcon: {
      gradient: 'linear-gradient(135deg, #ff006e 0%, #ff8fab 100%)',
      shadow: boxShadow.bloom,
      blurGradient: 'linear-gradient(135deg, #ff006e 0%, #ff4e8d 50%, #ff8fab 100%)',
    },
  },

  // Animation values
  animation: {
    duration: {
      fast: '150ms',
      normal: '300ms',
      slow: '500ms',
    },
    easing: {
      ease: 'ease',
      easeIn: 'ease-in',
      easeOut: 'ease-out',
      easeInOut: 'ease-in-out',
    },
  },

  // Breakpoints
  breakpoints: {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    '2xl': '1536px',
  },

  // Z-index values
  zIndex: {
    dropdown: 1000,
    sticky: 1020,
    fixed: 1030,
    modal: 1040,
    tooltip: 1070,
  },
} as const

export type Theme = typeof theme
export default theme