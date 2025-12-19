/**
 * Boilerplate Template Functions
 * Generates config files for Next.js project export
 */

export function generatePackageJson(appName: string, needsDatabase: boolean): string {
  const sanitizedName = appName.toLowerCase().replace(/[^a-z0-9-]/g, '-')

  const deps: Record<string, string> = {
    "next": "14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0"
  }

  if (needsDatabase) {
    deps["@supabase/supabase-js"] = "^2.39.0"
  }

  return JSON.stringify({
    "name": sanitizedName,
    "version": "0.1.0",
    "private": true,
    "scripts": {
      "dev": "next dev",
      "build": "next build",
      "start": "next start",
      "lint": "next lint"
    },
    "dependencies": deps,
    "devDependencies": {
      "@types/node": "^20",
      "@types/react": "^18",
      "@types/react-dom": "^18",
      "typescript": "^5",
      "tailwindcss": "^3.4.0",
      "postcss": "^8",
      "autoprefixer": "^10.0.1",
      "eslint": "^8",
      "eslint-config-next": "14.2.0"
    }
  }, null, 2)
}

export function generateTsConfig(): string {
  return JSON.stringify({
    "compilerOptions": {
      "lib": ["dom", "dom.iterable", "esnext"],
      "allowJs": true,
      "skipLibCheck": true,
      "strict": true,
      "noEmit": true,
      "esModuleInterop": true,
      "module": "esnext",
      "moduleResolution": "bundler",
      "resolveJsonModule": true,
      "isolatedModules": true,
      "jsx": "preserve",
      "incremental": true,
      "plugins": [
        {
          "name": "next"
        }
      ],
      "paths": {
        "@/*": ["./*"]
      }
    },
    "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
    "exclude": ["node_modules"]
  }, null, 2)
}

export function generateNextConfig(): string {
  return `/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
};

export default nextConfig;
`
}

export function generateTailwindConfig(): string {
  return `import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;
`
}

export function generatePostCssConfig(): string {
  return `export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
`
}

export function generateGitignore(): string {
  return `# See https://help.github.com/articles/ignoring-files/ for more about ignoring files.

# dependencies
/node_modules
/.pnp
.pnp.js
.yarn/install-state.gz

# testing
/coverage

# next.js
/.next/
/out/

# production
/build

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# local env files
.env*.local
.env

# vercel
.vercel

# typescript
*.tsbuildinfo
next-env.d.ts
`
}

export function generateEnvExample(needsDatabase: boolean): string {
  if (!needsDatabase) {
    return `# Add your environment variables here
# NEXT_PUBLIC_API_URL=
`
  }

  return `# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your-project-url.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Optional: Add other environment variables below
`
}

export function generateReadme(appName: string, description: string, needsDatabase: boolean): string {
  const dbInstructions = needsDatabase ? `
3. Set up Supabase:
   - Create a Supabase project at https://supabase.com
   - Copy your project URL and anon key to \`.env.local\`
   - Run the schema migration in \`supabase/schema.sql\`
` : ''

  return `# ${appName}

${description}

Generated with VIBD AI - https://vibd.ai

## Getting Started

1. Install dependencies:
\`\`\`bash
npm install
\`\`\`

2. Set up environment variables:
\`\`\`bash
cp .env.example .env.local
# Edit .env.local with your configuration
\`\`\`
${dbInstructions}
${needsDatabase ? '4' : '3'}. Run the development server:
\`\`\`bash
npm run dev
\`\`\`

${needsDatabase ? '5' : '4'}. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

- \`/app\` - Next.js App Router pages and components
- \`/supabase\` - Database schema and migrations${needsDatabase ? '' : ' (if applicable)'}

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS${needsDatabase ? '\n- **Database:** Supabase (PostgreSQL)' : ''}
- **Deployment:** Vercel

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)${needsDatabase ? '\n- [Supabase Documentation](https://supabase.com/docs)' : ''}

## Deploy

The easiest way to deploy is using [Vercel](https://vercel.com):

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)
`
}

export function generateRootLayout(): string {
  return `import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "My App",
  description: "Generated with VIBD AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`
}

export function generateGlobalCss(): string {
  return `@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --background: #ffffff;
  --foreground: #171717;
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
    --foreground: #ededed;
  }
}

body {
  color: var(--foreground);
  background: var(--background);
  font-family: Arial, Helvetica, sans-serif;
}

@layer utilities {
  .text-balance {
    text-wrap: balance;
  }
}
`
}
