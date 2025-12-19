'use client'

import { Sandpack } from '@codesandbox/sandpack-react'
import { useEffect, useState } from 'react'

interface SandpackPreviewProps {
  files: Record<string, string>
  className?: string
}

export function SandpackPreview({ files, className }: SandpackPreviewProps) {
  const [isClient, setIsClient] = useState(false)

  // Only render Sandpack on client side to avoid hydration issues
  useEffect(() => {
    setIsClient(true)
  }, [])

  if (!isClient) {
    return (
      <div className={`${className} flex items-center justify-center bg-gray-50 dark:bg-[#1D1D1D]`}>
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4">
            <div className="w-full h-full border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading preview...</p>
        </div>
      </div>
    )
  }

  // Convert generated files to Sandpack format (add leading slash)
  const sandpackFiles = Object.entries(files).reduce((acc, [path, content]) => {
    // Ensure path starts with /
    const normalizedPath = path.startsWith('/') ? path : `/${path}`
    acc[normalizedPath] = content
    return acc
  }, {} as Record<string, string>)

  // Extract package.json to get dependencies
  const packageJsonContent = files['package.json'] || '{}'
  let dependencies = {}
  try {
    const pkg = JSON.parse(packageJsonContent)
    dependencies = { ...pkg.dependencies, ...pkg.devDependencies }
  } catch (e) {
    console.error('Failed to parse package.json:', e)
  }

  return (
    <div className={className}>
      <Sandpack
        files={sandpackFiles}
        theme="dark"
        options={{
          showNavigator: true,
          showTabs: true,
          showLineNumbers: true,
          showInlineErrors: true,
          wrapContent: true,
          editorHeight: '100%',
          editorWidthPercentage: 45,
          autorun: true,
          recompileMode: 'delayed',
          recompileDelay: 500,
          bundlerTimeOut: 30000,
          activeFile: '/src/App.tsx',
        }}
        customSetup={{
          dependencies,
          environment: 'node',
        }}
      />
    </div>
  )
}
