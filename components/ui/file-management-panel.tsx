'use client'

import { useState } from 'react'
import { ChevronRight, ChevronDown, File, Folder, FolderOpen, Download, Package } from 'lucide-react'
import { Button } from './button'

interface FileNode {
  path: string
  name: string
  type: 'file' | 'folder'
  children?: FileNode[]
  content?: string
}

interface FileManagementPanelProps {
  files: Record<string, string>
  selectedFile: string | null
  onFileSelect: (path: string) => void
  className?: string
}

/**
 * FileManagementPanel - File tree explorer for generated files
 * Shows folder structure and allows file selection
 */
export function FileManagementPanel({
  files,
  selectedFile,
  onFileSelect,
  className = ''
}: FileManagementPanelProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['root']))

  // Convert flat file map to tree structure
  const buildFileTree = (files: Record<string, string>): FileNode => {
    const root: FileNode = {
      path: 'root',
      name: 'Project Files',
      type: 'folder',
      children: []
    }

    const folders: Map<string, FileNode> = new Map([['root', root]])

    Object.entries(files).forEach(([path, content]) => {
      const parts = path.split('/')
      let currentPath = 'root'

      // Create folders
      for (let i = 0; i < parts.length - 1; i++) {
        const folderName = parts[i]
        const folderPath = `${currentPath}/${folderName}`

        if (!folders.has(folderPath)) {
          const folder: FileNode = {
            path: folderPath,
            name: folderName,
            type: 'folder',
            children: []
          }
          folders.set(folderPath, folder)
          folders.get(currentPath)?.children?.push(folder)
        }

        currentPath = folderPath
      }

      // Add file
      const fileName = parts[parts.length - 1]
      const file: FileNode = {
        path,
        name: fileName,
        type: 'file',
        content
      }
      folders.get(currentPath)?.children?.push(file)
    })

    // Sort children (folders first, then files, alphabetically)
    const sortChildren = (node: FileNode) => {
      if (node.children) {
        node.children.sort((a, b) => {
          if (a.type !== b.type) {
            return a.type === 'folder' ? -1 : 1
          }
          return a.name.localeCompare(b.name)
        })
        node.children.forEach(sortChildren)
      }
    }
    sortChildren(root)

    return root
  }

  const fileTree = buildFileTree(files)

  const toggleFolder = (path: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev)
      if (next.has(path)) {
        next.delete(path)
      } else {
        next.add(path)
      }
      return next
    })
  }

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase()
    const icons: Record<string, string> = {
      'tsx': '⚛️',
      'ts': '🔷',
      'jsx': '⚛️',
      'js': '🟨',
      'css': '🎨',
      'json': '📦',
      'md': '📝',
      'html': '🌐',
      'env': '🔐',
      'gitignore': '📌'
    }
    return icons[ext || ''] || '📄'
  }

  const handleDownloadAll = () => {
    // Create a simple text representation of all files
    let allContent = ''
    Object.entries(files).forEach(([path, content]) => {
      allContent += `\n\n=== ${path} ===\n\n${content}`
    })

    const blob = new Blob([allContent], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'project-files.txt'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const renderNode = (node: FileNode, depth: number = 0) => {
    if (node.type === 'folder') {
      const isExpanded = expandedFolders.has(node.path)
      const hasChildren = node.children && node.children.length > 0

      return (
        <div key={node.path}>
          <div
            onClick={() => hasChildren && toggleFolder(node.path)}
            className={`flex items-center gap-2 px-3 lg:px-2 xl:px-3 py-1.5 lg:py-1 xl:py-1.5 hover:bg-gray-100 dark:hover:bg-[#2A2A2A] cursor-pointer rounded text-sm ${
              depth === 0 ? 'font-semibold' : ''
            }`}
            style={{ paddingLeft: `${depth * 12 + 12}px` }}
          >
            {hasChildren && (
              isExpanded ? (
                <ChevronDown className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400" />
              )
            )}
            {isExpanded ? (
              <FolderOpen className="h-4 w-4 text-blue-500 dark:text-blue-400" />
            ) : (
              <Folder className="h-4 w-4 text-blue-500 dark:text-blue-400" />
            )}
            <span className="text-gray-900 dark:text-white">{node.name}</span>
            {node.children && (
              <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">
                {node.children.length}
              </span>
            )}
          </div>

          {isExpanded && node.children && (
            <div>
              {node.children.map((child) => renderNode(child, depth + 1))}
            </div>
          )}
        </div>
      )
    }

    // File node
    const isSelected = node.path === selectedFile

    return (
      <div
        key={node.path}
        onClick={() => onFileSelect(node.path)}
        className={`flex items-center gap-2 px-3 lg:px-2 xl:px-3 py-1.5 lg:py-1 xl:py-1.5 cursor-pointer rounded text-sm ${
          isSelected
            ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
            : 'hover:bg-gray-100 dark:hover:bg-[#2A2A2A] text-gray-700 dark:text-gray-300'
        }`}
        style={{ paddingLeft: `${depth * 12 + 12}px` }}
      >
        <File className={`h-4 w-4 ${isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'}`} />
        <span className="text-sm">{getFileIcon(node.name)}</span>
        <span className="flex-1 truncate">{node.name}</span>
      </div>
    )
  }

  const fileCount = Object.keys(files).length

  return (
    <div className={`flex flex-col h-full bg-white dark:bg-[#1D1D1D] border border-gray-200 dark:border-[#2A2A2A] rounded-lg ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#181818]">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-gray-500 dark:text-gray-400" />
          <span className="font-semibold text-sm text-gray-900 dark:text-white">Files</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">({fileCount})</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleDownloadAll}
          title="Download all files"
          className="h-7 w-7"
        >
          <Download className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* File Tree */}
      <div className="flex-1 overflow-y-auto p-2">
        {fileCount === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6">
            <File className="h-12 w-12 text-gray-300 dark:text-gray-600 mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400">No files generated yet</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Start a chat to generate your app
            </p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {renderNode(fileTree)}
          </div>
        )}
      </div>

      {/* Footer */}
      {fileCount > 0 && (
        <div className="px-4 py-2 border-t border-gray-200 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#181818]">
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {selectedFile ? (
              <span>Selected: <span className="font-mono">{selectedFile}</span></span>
            ) : (
              <span>Select a file to view</span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
