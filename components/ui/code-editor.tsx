'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button } from './button'
import { VibdBadge } from './vibd-badge'
import { Copy, Check, Download, Maximize2, Minimize2 } from 'lucide-react'

export interface CodeFile {
  id: string
  name: string
  content: string
  language: string
  type: 'file' | 'folder'
  children?: CodeFile[]
}

export interface CodeEditorProps {
  file: CodeFile
  onChange?: (content: string) => void
  readOnly?: boolean
  showLineNumbers?: boolean
  showMinimap?: boolean
  className?: string
}

const CodeEditor = React.forwardRef<HTMLDivElement, CodeEditorProps>(
  ({ file, onChange, readOnly = false, showLineNumbers = true, className }, ref) => {
    const [copied, setCopied] = React.useState(false)
    const [isFullscreen, setIsFullscreen] = React.useState(false)
    const textareaRef = React.useRef<HTMLTextAreaElement>(null)

    const handleCopy = async () => {
      await navigator.clipboard.writeText(file.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }

    const handleDownload = () => {
      const blob = new Blob([file.content], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = file.name
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }

    const getLanguageIcon = (language: string) => {
      const icons: Record<string, string> = {
        tsx: '⚛️',
        ts: '🔷',
        jsx: '⚛️',
        js: '🟨',
        css: '🎨',
        html: '🌐',
        json: '📦',
        md: '📝',
        py: '🐍',
        java: '☕',
        cpp: '⚙️',
        c: '⚙️',
        go: '🐹',
        rust: '🦀',
        php: '🐘',
        sql: '🗄️',
      }
      return icons[language.toLowerCase()] || '📄'
    }

    const getLanguageColor = (language: string) => {
      const colors: Record<string, string> = {
        tsx: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
        ts: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
        jsx: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300',
        js: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
        css: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
        html: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
        json: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        md: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        py: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
        java: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
        cpp: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        c: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        go: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300',
        rust: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
        php: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300',
        sql: 'bg-pink-100 text-pink-700 dark:bg-pink-900 dark:text-pink-300',
      }
      return colors[language.toLowerCase()] || 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
    }

    // Generate line numbers
    const lines = file.content.split('\n')
    const lineNumbers = Array.from({ length: lines.length }, (_, i) => i + 1)

    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col h-full bg-white dark:bg-[#1D1D1D] border border-gray-200 dark:border-[#2A2A2A] rounded-lg overflow-hidden',
          isFullscreen && 'fixed inset-0 z-50 rounded-none',
          className
        )}
      >
        {/* Editor Header */}
        <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#181818]">
          <div className="flex items-center gap-3">
            <span className="text-lg">{getLanguageIcon(file.language)}</span>
            <div>
              <div className="font-medium text-gray-900 dark:text-white">{file.name}</div>
              <div className="flex items-center gap-2">
                <VibdBadge size="sm" className={getLanguageColor(file.language)}>
                  {file.language.toUpperCase()}
                </VibdBadge>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {lines.length} lines • {file.content.length} characters
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCopy}
              title="Copy code"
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
            >
              <Download className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsFullscreen(!isFullscreen)}
              title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Editor Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Line Numbers */}
          {showLineNumbers && (
            <div className="flex-shrink-0 bg-gray-50 dark:bg-[#181818] border-r border-gray-200 dark:border-[#2A2A2A] text-right text-xs text-gray-500 dark:text-gray-400 select-none">
              <div className="py-4">
                {lineNumbers.map((lineNum) => (
                  <div
                    key={lineNum}
                    className="px-3 h-4 leading-4 hover:bg-gray-100 dark:hover:bg-[#2A2A2A]"
                    style={{ fontFamily: 'Geist Mono, monospace' }}
                  >
                    {lineNum}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Code Content */}
          <div className="flex-1 overflow-auto">
            {readOnly ? (
              <pre className="p-4 text-xs leading-4 text-gray-900 dark:text-gray-100 whitespace-pre-wrap font-mono">
                <code>{file.content}</code>
              </pre>
            ) : (
              <textarea
                ref={textareaRef}
                value={file.content}
                onChange={(e) => onChange?.(e.target.value)}
                className="w-full h-full p-4 text-xs leading-4 text-gray-900 dark:text-gray-100 font-mono resize-none border-0 outline-0 bg-transparent placeholder:text-gray-400 dark:placeholder:text-gray-500"
                style={{
                  fontFamily: 'Geist Mono, monospace',
                  minHeight: `${lines.length * 16}px`,
                }}
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
              />
            )}
          </div>
        </div>

        {/* Editor Footer */}
        <div className="flex items-center justify-between px-4 py-2 bg-gray-50 dark:bg-[#181818] border-t border-gray-200 dark:border-[#2A2A2A] text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-4">
            <span>Ln {lines.length}</span>
            <span>UTF-8</span>
            <span>{file.language}</span>
          </div>

          <div className="flex items-center gap-4">
            {!readOnly && (
              <span className="text-green-600">● Saved</span>
            )}
            <span>VIBD Editor</span>
          </div>
        </div>
      </div>
    )
  }
)
CodeEditor.displayName = 'CodeEditor'

export { CodeEditor }