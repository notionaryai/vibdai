/**
 * Project Component Types
 */

export interface FileNode {
  id: string
  name: string
  type: 'file' | 'folder'
  children?: FileNode[]
  icon?: string
  color?: string
}

export interface ProjectFile {
  id: string
  name: string
  language: string
  type: 'file'
  content: string
}
