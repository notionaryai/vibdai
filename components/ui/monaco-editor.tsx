'use client'

import { useState, useEffect } from 'react'
import Editor from '@monaco-editor/react'
import { Copy, Check, Download, Maximize2, Minimize2, FileCode } from 'lucide-react'
import { Button } from './button'

interface MonacoEditorProps {
  fileName: string
  content: string
  language?: string
  onChange?: (value: string) => void
  readOnly?: boolean
  height?: string
  className?: string
}

/**
 * MonacoEditor - Code editor using Monaco (VS Code editor)
 * Provides syntax highlighting, intellisense, and other advanced features
 */
export function MonacoEditor({
  fileName,
  content,
  language,
  onChange,
  readOnly = false,
  height = '100%',
  className = ''
}: MonacoEditorProps) {
  const [copied, setCopied] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [editorTheme, setEditorTheme] = useState<'vs-dark' | 'light'>('vs-dark')

  // Detect system theme
  useEffect(() => {
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    setEditorTheme(isDark ? 'vs-dark' : 'light')

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (e: MediaQueryListEvent) => {
      setEditorTheme(e.matches ? 'vs-dark' : 'light')
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = () => {
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const getLanguageFromFileName = (name: string): string => {
    if (language) return language

    const ext = name.split('.').pop()?.toLowerCase()
    const languageMap: Record<string, string> = {
      'tsx': 'typescript',
      'ts': 'typescript',
      'jsx': 'javascript',
      'js': 'javascript',
      'json': 'json',
      'css': 'css',
      'scss': 'scss',
      'html': 'html',
      'md': 'markdown',
      'py': 'python',
      'java': 'java',
      'cpp': 'cpp',
      'c': 'c',
      'go': 'go',
      'rs': 'rust',
      'php': 'php',
      'sql': 'sql',
      'sh': 'shell',
      'yml': 'yaml',
      'yaml': 'yaml'
    }
    return languageMap[ext || ''] || 'plaintext'
  }

  const detectedLanguage = getLanguageFromFileName(fileName)
  const lineCount = content.split('\n').length

  return (
    <div
      className={`flex flex-col bg-white dark:bg-[#1D1D1D] border border-gray-200 dark:border-[#2A2A2A] rounded-lg overflow-hidden ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none' : ''
      } ${className}`}
      style={{ height: isFullscreen ? '100vh' : height }}
    >
      {/* Editor Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#181818]">
        <div className="flex items-center gap-3">
          <FileCode className="h-4 w-4 text-gray-500 dark:text-gray-400" />
          <div>
            <div className="font-medium text-sm text-gray-900 dark:text-white">{fileName}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {lineCount} lines • {content.length} characters • {detectedLanguage}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleCopy}
            title="Copy code"
            className="h-8 w-8"
          >
            {copied ? (
              <Check className="h-4 w-4 text-green-500" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleDownload}
            title="Download file"
            className="h-8 w-8"
          >
            <Download className="h-4 w-4" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="h-8 w-8"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Monaco Editor */}
      <div className="flex-1">
        <Editor
          height="100%"
          language={detectedLanguage}
          value={content}
          theme={editorTheme}
          onChange={(value) => onChange?.(value || '')}
          options={{
            readOnly,
            minimap: { enabled: lineCount > 50 },
            fontSize: 13,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            wordWrap: 'on',
            tabSize: 2,
            insertSpaces: true,
            renderWhitespace: 'selection',
            bracketPairColorization: { enabled: true },
            folding: true,
            fontFamily: 'Geist Mono, Menlo, Monaco, Courier New, monospace',
            padding: { top: 16, bottom: 16 },
          }}
          loading={
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white"></div>
            </div>
          }
        />
      </div>

      {/* Editor Footer */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-50 dark:bg-[#181818] border-t border-gray-200 dark:border-[#2A2A2A] text-xs text-gray-500 dark:text-gray-400">
        <div className="flex items-center gap-4">
          <span>Ln {lineCount}</span>
          <span>UTF-8</span>
          <span className="uppercase">{detectedLanguage}</span>
        </div>

        <div className="flex items-center gap-4">
          {readOnly ? (
            <span className="text-gray-500">● Read-only</span>
          ) : (
            <span className="text-green-600">● Ready</span>
          )}
          <span>Monaco Editor</span>
        </div>
      </div>
    </div>
  )
}
