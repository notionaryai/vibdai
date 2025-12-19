'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button } from './button'
import { Input } from './input'
import {
  ChevronRight,
  ChevronDown,
  FileText,
  Folder,
  FolderOpen,
  Search,
  Plus,
  MoreHorizontal,
  Download,
  Copy,
  Trash2,
  Edit,
} from 'lucide-react'

export interface FileNode {
  id: string
  name: string
  type: 'file' | 'folder'
  content?: string
  language?: string
  children?: FileNode[]
  path?: string
}

export interface FileExplorerProps {
  files: FileNode[]
  selectedFile?: FileNode
  onFileSelect?: (file: FileNode) => void
  onFileCreate?: (parentId: string, name: string, type: 'file' | 'folder') => void
  onFileRename?: (fileId: string, newName: string) => void
  onFileDelete?: (fileId: string) => void
  onFileCopy?: (fileId: string) => void
  onFileDownload?: (fileId: string) => void
  showSearch?: boolean
  className?: string
}

const FileExplorer = React.forwardRef<HTMLDivElement, FileExplorerProps>(
  ({
    files,
    selectedFile,
    onFileSelect,
    onFileCreate,
    onFileRename,
    onFileDelete,
    onFileCopy,
    onFileDownload,
    showSearch = true,
    className,
  }, ref) => {
    const [expandedFolders, setExpandedFolders] = React.useState<Set<string>>(new Set(['1']))
    const [searchQuery, setSearchQuery] = React.useState('')
    const [contextMenu, setContextMenu] = React.useState<{
      x: number
      y: number
      file: FileNode
    } | null>(null)

    const getFileIcon = (file: FileNode) => {
      if (file.type === 'folder') {
        return expandedFolders.has(file.id) ? FolderOpen : Folder
      }

      const language = file.language?.toLowerCase() || ''
      const name = file.name.toLowerCase()

      // Language-specific icons
      if (language === 'tsx' || name.endsWith('.tsx')) return '⚛️'
      if (language === 'ts' || name.endsWith('.ts')) return '🔷'
      if (language === 'jsx' || name.endsWith('.jsx')) return '⚛️'
      if (language === 'js' || name.endsWith('.js')) return '🟨'
      if (language === 'css' || name.endsWith('.css')) return '🎨'
      if (language === 'html' || name.endsWith('.html')) return '🌐'
      if (language === 'json' || name.endsWith('.json')) return '📦'
      if (language === 'md' || name.endsWith('.md')) return '📝'
      if (name === 'package.json') return '📦'
      if (name === 'tsconfig.json') return '🔧'
      if (name === 'readme.md') return '📖'

      return FileText
    }

    const toggleFolder = (folderId: string) => {
      const newExpanded = new Set(expandedFolders)
      if (newExpanded.has(folderId)) {
        newExpanded.delete(folderId)
      } else {
        newExpanded.add(folderId)
      }
      setExpandedFolders(newExpanded)
    }

    const handleFileSelect = (file: FileNode) => {
      if (file.type === 'folder') {
        toggleFolder(file.id)
      } else {
        onFileSelect?.(file)
      }
    }

    const handleContextMenu = (e: React.MouseEvent, file: FileNode) => {
      e.preventDefault()
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        file,
      })
    }

    const closeContextMenu = () => {
      setContextMenu(null)
    }

    const filterFiles = (nodes: FileNode[], query: string): FileNode[] => {
      if (!query) return nodes

      return nodes.reduce<FileNode[]>((filtered, node) => {
        if (node.name.toLowerCase().includes(query.toLowerCase())) {
          filtered.push(node)
        } else if (node.type === 'folder' && node.children) {
          const filteredChildren = filterFiles(node.children, query)
          if (filteredChildren.length > 0) {
            filtered.push({
              ...node,
              children: filteredChildren,
            })
          }
        }
        return filtered
      }, [])
    }

    const renderFileNode = (node: FileNode, depth = 0) => {
      const Icon = getFileIcon(node)
      const isSelected = selectedFile?.id === node.id
      const isExpanded = expandedFolders.has(node.id)
      const hasChildren = node.children && node.children.length > 0

      return (
        <div key={node.id}>
          <div
            className={cn(
              'group flex items-center gap-2 px-2 py-1.5 text-sm cursor-pointer hover:bg-gray-100 rounded-md transition-colors',
              isSelected && 'bg-blue-50 text-blue-700',
              'select-none'
            )}
            style={{ paddingLeft: `${depth * 12 + 8}px` }}
            onClick={() => handleFileSelect(node)}
            onContextMenu={(e) => handleContextMenu(e, node)}
          >
            {/* Folder chevron */}
            {node.type === 'folder' && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  toggleFolder(node.id)
                }}
                className="p-0.5 hover:bg-gray-200 rounded"
              >
                {isExpanded ? (
                  <ChevronDown className="h-3 w-3 text-gray-500" />
                ) : (
                  <ChevronRight className="h-3 w-3 text-gray-500" />
                )}
              </button>
            )}

            {/* File icon */}
            <div className="flex-shrink-0 w-4 flex items-center justify-center">
              {typeof Icon === 'string' ? (
                <span className="text-sm">{Icon}</span>
              ) : (
                <Icon className="h-4 w-4 text-gray-500" />
              )}
            </div>

            {/* File name */}
            <span className="flex-1 truncate">{node.name}</span>

            {/* File actions */}
            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={(e) => {
                  e.stopPropagation()
                  handleContextMenu(e, node)
                }}
              >
                <MoreHorizontal className="h-3 w-3" />
              </Button>
            </div>
          </div>

          {/* Render children */}
          {node.type === 'folder' && isExpanded && hasChildren && (
            <div>
              {node.children?.map((child) => renderFileNode(child, depth + 1))}
            </div>
          )}
        </div>
      )
    }

    const filteredFiles = searchQuery ? filterFiles(files, searchQuery) : files

    React.useEffect(() => {
      const handleClickOutside = () => closeContextMenu()
      document.addEventListener('click', handleClickOutside)
      return () => document.removeEventListener('click', handleClickOutside)
    }, [])

    return (
      <div ref={ref} className={cn('h-full flex flex-col bg-white', className)}>
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-gray-900">Files</h3>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onFileCreate?.('', 'new-file.js', 'file')}
              title="Create new file"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {/* Search */}
          {showSearch && (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search files..."
                className="pl-10 h-8 text-sm"
              />
            </div>
          )}
        </div>

        {/* File Tree */}
        <div className="flex-1 overflow-y-auto p-2">
          {filteredFiles.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              {searchQuery ? 'No files found' : 'No files in project'}
            </div>
          ) : (
            <div className="space-y-1">
              {filteredFiles.map((file) => renderFileNode(file))}
            </div>
          )}
        </div>

        {/* Context Menu */}
        {contextMenu && (
          <>
            {/* Backdrop */}
            <div className="fixed inset-0 z-40" onClick={closeContextMenu} />

            {/* Menu */}
            <div
              className="fixed z-50 w-48 bg-white border border-gray-200 rounded-lg shadow-lg py-2"
              style={{
                left: contextMenu.x,
                top: contextMenu.y,
              }}
            >
              <button
                onClick={() => {
                  onFileSelect?.(contextMenu.file)
                  closeContextMenu()
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3"
              >
                <Edit className="h-4 w-4" />
                Open
              </button>

              <div className="border-t border-gray-100 my-2" />

              <button
                onClick={() => {
                  onFileCopy?.(contextMenu.file.id)
                  closeContextMenu()
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3"
              >
                <Copy className="h-4 w-4" />
                Copy
              </button>

              <button
                onClick={() => {
                  onFileDownload?.(contextMenu.file.id)
                  closeContextMenu()
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3"
              >
                <Download className="h-4 w-4" />
                Download
              </button>

              <button
                onClick={() => {
                  console.log('Rename', contextMenu.file.name)
                  closeContextMenu()
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3"
              >
                <Edit className="h-4 w-4" />
                Rename
              </button>

              <div className="border-t border-gray-100 my-2" />

              <button
                onClick={() => {
                  onFileDelete?.(contextMenu.file.id)
                  closeContextMenu()
                }}
                className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-3"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </div>
          </>
        )}
      </div>
    )
  }
)
FileExplorer.displayName = 'FileExplorer'

export { FileExplorer }