/**
 * Vite Boilerplate Generators
 * Generates configuration files for Vite + React + TypeScript + Tailwind CSS
 * Phase 7, Step 7.1 of React + Vite Migration
 */

/**
 * Generate package.json with Vite scripts
 */
export function generatePackageJson(appName: string): string {
  const packageJson = {
    name: appName.toLowerCase().replace(/\s+/g, '-'),
    type: "module",
    version: "0.1.0",
    scripts: {
      dev: "vite",
      build: "tsc && vite build",
      preview: "vite preview"
    },
    dependencies: {
      "react": "^18.3.0",
      "react-dom": "^18.3.0",
      "react-router-dom": "^6.22.0",
      "@supabase/supabase-js": "^2.39.0"
    },
    devDependencies: {
      "@types/react": "^18.2.0",
      "@types/react-dom": "^18.2.0",
      "@vitejs/plugin-react": "^4.2.0",
      "typescript": "^5.3.0",
      "vite": "^5.1.0",
      "tailwindcss": "^3.4.0",
      "postcss": "^8.4.0",
      "autoprefixer": "^10.4.0"
    }
  }

  return JSON.stringify(packageJson, null, 2)
}

/**
 * Generate vite.config.ts
 * Uses Vite-native path aliasing (no Node.js path module needed)
 * This works in ES modules without requiring __dirname
 */
export function generateViteConfig(): string {
  return `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': '/src'
    }
  },
  server: {
    port: 5173,
    strictPort: false
  }
})
`
}

/**
 * Generate tsconfig.json (Vite-compatible)
 */
export function generateTsConfig(): string {
  const tsConfig = {
    compilerOptions: {
      target: "ES2020",
      useDefineForClassFields: true,
      lib: ["ES2020", "DOM", "DOM.Iterable"],
      module: "ESNext",
      skipLibCheck: true,
      moduleResolution: "bundler",
      allowImportingTsExtensions: true,
      resolveJsonModule: true,
      isolatedModules: true,
      noEmit: true,
      jsx: "react-jsx",
      strict: true,
      noUnusedLocals: true,
      noUnusedParameters: true,
      noFallthroughCasesInSwitch: true,
      baseUrl: ".",
      paths: {
        "@/*": ["./src/*"]
      }
    },
    include: ["src"],
    references: [{ path: "./tsconfig.node.json" }]
  }

  return JSON.stringify(tsConfig, null, 2)
}

/**
 * Generate tsconfig.node.json (for Vite config)
 */
export function generateTsConfigNode(): string {
  const tsConfigNode = {
    compilerOptions: {
      composite: true,
      skipLibCheck: true,
      module: "ESNext",
      moduleResolution: "bundler",
      allowSyntheticDefaultImports: true
    },
    include: ["vite.config.ts"]
  }

  return JSON.stringify(tsConfigNode, null, 2)
}

/**
 * Generate tailwind.config.js (JavaScript file required by fixing-agent validation)
 * Uses JSDoc for type hints instead of TypeScript
 */
export function generateTailwindConfig(): string {
  return `/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
          950: '#082f49',
        }
      }
    },
  },
  plugins: [],
}
`
}

/**
 * Generate postcss.config.mjs
 */
export function generatePostcssConfig(): string {
  return `export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
`
}

/**
 * Generate all boilerplate files
 * @param appName - Name of the app
 * @returns Record of filename -> content
 */
export function generateAllBoilerplate(appName: string): Record<string, string> {
  return {
    'package.json': generatePackageJson(appName),
    'vite.config.ts': generateViteConfig(),
    'tsconfig.json': generateTsConfig(),
    'tsconfig.node.json': generateTsConfigNode(),
    'tailwind.config.js': generateTailwindConfig(),
    'postcss.config.mjs': generatePostcssConfig()
  }
}
