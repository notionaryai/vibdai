/**
 * Chat Component Types
 */

export interface ChatAction {
  type: 'search' | 'file_edit' | 'create' | 'delete'
  description: string
  icon?: string
}

export interface ChatMessage {
  id: string
  type: 'user' | 'ai'
  content: string | React.ReactNode
  actions?: ChatAction[]
  timestamp?: Date
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  actions?: ChatAction[]
  createdAt?: Date
}
