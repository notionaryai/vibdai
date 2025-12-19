import { useState } from 'react'
import { ChevronRight, FolderTree, FileText } from 'lucide-react'
import type { FileNode } from './types'

interface FileExplorerProps {
  files: FileNode[]
  selectedFile?: string
  onFileSelect?: (file: FileNode) => void
  className?: string
}

/**
 * FileExplorer - File tree component for project files
 * Displays folders and files with expand/collapse functionality
 */
export function FileExplorer({
  files,
  selectedFile,
  onFileSelect,
  className = ''
}: FileExplorerProps) {
  return (
    <div className={`w-44 border-r border-gray-200 dark:border-[#2A2A2A] flex flex-col ${className}`}>
      {/* Header */}
      <div className="px-2 py-2 border-b border-gray-100 dark:border-[#2A2A2A]">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          <FolderTree className="h-4 w-4" />
          <span>Files</span>
        </div>
      </div>

      {/* File Tree */}
      <div className="flex-1 overflow-auto">
        <div className="p-1">
          <div className="space-y-0.5">
            {files.map((node) => (
              <FileTreeNode
                key={node.id}
                node={node}
                selectedFile={selectedFile}
                onFileSelect={onFileSelect}
                depth={0}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

interface FileTreeNodeProps {
  node: FileNode
  selectedFile?: string
  onFileSelect?: (file: FileNode) => void
  depth: number
}

function FileTreeNode({ node, selectedFile, onFileSelect, depth }: FileTreeNodeProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const isFolder = node.type === 'folder'
  const isSelected = selectedFile === node.id
  const paddingLeft = depth * 12

  const handleClick = () => {
    if (isFolder) {
      setIsExpanded(!isExpanded)
    } else if (onFileSelect) {
      onFileSelect(node)
    }
  }

  // Get icon color based on file type
  const getIconColor = () => {
    if (node.color) return node.color
    if (isFolder) return 'text-blue-500'
    if (node.name.endsWith('.json')) return 'text-orange-500'
    if (node.name.endsWith('.ts') || node.name.endsWith('.tsx')) return 'text-blue-500'
    return 'text-gray-500'
  }

  return (
    <>
      <div
        onClick={handleClick}
        className={`flex items-center gap-2 px-2 py-1.5 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#2A2A2A] rounded cursor-pointer ${
          isSelected ? 'bg-gray-50 dark:bg-[#2A2A2A]' : ''
        }`}
        style={{ paddingLeft: `${paddingLeft + 8}px` }}
      >
        {isFolder ? (
          <ChevronRight
            className={`h-3 w-3 flex-shrink-0 transition-transform ${
              isExpanded ? 'rotate-90' : ''
            }`}
          />
        ) : (
          <div className="w-3 flex-shrink-0"></div>
        )}

        {isFolder ? (
          <FolderTree className={`h-3.5 w-3.5 flex-shrink-0 ${getIconColor()}`} />
        ) : (
          <FileText className={`h-3.5 w-3.5 flex-shrink-0 ${getIconColor()}`} />
        )}

        <span className="truncate">{node.name}</span>
      </div>

      {/* Render children if folder is expanded */}
      {isFolder && isExpanded && node.children && (
        <>
          {node.children.map((child) => (
            <FileTreeNode
              key={child.id}
              node={child}
              selectedFile={selectedFile}
              onFileSelect={onFileSelect}
              depth={depth + 1}
            />
          ))}
        </>
      )}
    </>
  )
}
