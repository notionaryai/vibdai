import JSZip from 'jszip'
import {
  generatePackageJson,
  generateTsConfig,
  generateNextConfig,
  generateTailwindConfig,
  generatePostCssConfig,
  generateGitignore,
  generateEnvExample,
  generateReadme,
  generateRootLayout,
  generateGlobalCss
} from './templates.ts'

/**
 * Export Project Edge Function
 * Converts generated files into complete Next.js project ZIP
 */

interface ExportRequest {
  projectName: string
  description: string
  generatedFiles: Record<string, string>
  needsDatabase: boolean
}

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { projectName, description, generatedFiles, needsDatabase }: ExportRequest = await req.json()

    console.log(`Exporting project: ${projectName}`)
    console.log(`Files to export: ${Object.keys(generatedFiles).length}`)

    // Create ZIP
    const zip = new JSZip()
    const projectFolder = zip.folder(projectName.toLowerCase().replace(/[^a-z0-9-]/g, '-'))

    if (!projectFolder) {
      throw new Error('Failed to create project folder')
    }

    // 1. Add boilerplate files
    projectFolder.file('package.json', generatePackageJson(projectName, needsDatabase))
    projectFolder.file('tsconfig.json', generateTsConfig())
    projectFolder.file('next.config.mjs', generateNextConfig())
    projectFolder.file('tailwind.config.ts', generateTailwindConfig())
    projectFolder.file('postcss.config.mjs', generatePostCssConfig())
    projectFolder.file('.gitignore', generateGitignore())
    projectFolder.file('.env.example', generateEnvExample(needsDatabase))
    projectFolder.file('README.md', generateReadme(projectName, description, needsDatabase))

    // 2. Add app directory files
    const appFolder = projectFolder.folder('app')!
    appFolder.file('layout.tsx', generateRootLayout())
    appFolder.file('globals.css', generateGlobalCss())

    // 3. Restructure and add generated files
    for (const [filePath, content] of Object.entries(generatedFiles)) {
      // Convert pages/index.tsx → app/page.tsx
      if (filePath === 'pages/index.tsx') {
        appFolder.file('page.tsx', content)
        console.log('✓ Added app/page.tsx')
      }
      // Convert other pages → app/[page]/page.tsx
      else if (filePath.startsWith('pages/') && filePath.endsWith('.tsx')) {
        const pageName = filePath.replace('pages/', '').replace('.tsx', '')
        if (pageName !== 'index') {
          const pageFolder = appFolder.folder(pageName)!
          pageFolder.file('page.tsx', content)
          console.log(`✓ Added app/${pageName}/page.tsx`)
        }
      }
      // Convert components/*.tsx → app/components/*.tsx
      else if (filePath.startsWith('components/')) {
        const componentName = filePath.replace('components/', '')
        const componentsFolder = appFolder.folder('components')!
        componentsFolder.file(componentName, content)
        console.log(`✓ Added app/components/${componentName}`)
      }
      // Keep schema.sql in supabase folder
      else if (filePath === 'schema.sql' && needsDatabase) {
        const supabaseFolder = projectFolder.folder('supabase')!
        supabaseFolder.file('schema.sql', content)
        console.log('✓ Added supabase/schema.sql')
      }
      // Any other files go to root
      else {
        projectFolder.file(filePath, content)
        console.log(`✓ Added ${filePath}`)
      }
    }

    // 4. Generate ZIP
    const zipBlob = await zip.generateAsync({ type: 'uint8array' })
    console.log(`✓ ZIP created: ${zipBlob.length} bytes`)

    // 5. Return ZIP file
    return new Response(zipBlob, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${projectName.toLowerCase().replace(/[^a-z0-9-]/g, '-')}.zip"`,
      },
    })
  } catch (error) {
    console.error('Export error:', error)
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Export failed',
        details: error instanceof Error ? error.stack : undefined
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
