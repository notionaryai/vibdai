import { Search as SearchIcon, FileText } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { ChatMessage as ChatMessageType } from './types'

interface ChatMessageProps {
  message: ChatMessageType
}

/**
 * ChatMessage - Individual message bubble component
 * Renders user messages (right-aligned, grey) or AI messages (left-aligned, white)
 * with markdown support and syntax-highlighted code blocks
 */
export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.type === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`${isUser ? 'max-w-lg lg:max-w-md xl:max-w-lg' : 'max-w-3xl lg:max-w-2xl xl:max-w-3xl'}`}>
        {/* Message Content */}
        <div
          className={`${
            isUser
              ? 'bg-gray-200 dark:bg-[#2A2A2A] rounded-2xl rounded-tr-lg px-4 lg:px-3 xl:px-4 py-3 lg:py-2 xl:py-3'
              : ''
          }`}
        >
          {typeof message.content === 'string' ? (
            <div className="text-gray-900 dark:text-white prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ node, className, children, ...props }: any) {
                    const match = /language-(\w+)/.exec(className || '')
                    const language = match ? match[1] : ''
                    const inline = (props as any)?.inline

                    return !inline && language ? (
                      <div className="rounded-lg my-3">
                        <div className="bg-[#282c34] px-4 py-2 rounded-t-lg border-b border-gray-700">
                          <span className="text-xs text-gray-400 font-mono">{language}</span>
                        </div>
                        <pre className="bg-[#1D1D1D] p-4 rounded-b-lg overflow-x-auto">
                          <code className="text-sm font-mono text-gray-300">
                            {String(children).replace(/\n$/, '')}
                          </code>
                        </pre>
                      </div>
                    ) : (
                      <code
                        className="bg-gray-100 dark:bg-[#1D1D1D] px-1.5 py-0.5 rounded text-sm font-mono text-red-600 dark:text-red-400"
                        {...props}
                      >
                        {children}
                      </code>
                    )
                  },
                  p({ children }) {
                    return <p className="mb-3 last:mb-0 leading-relaxed">{children}</p>
                  },
                  ul({ children }) {
                    return <ul className="list-disc list-inside mb-3 space-y-1">{children}</ul>
                  },
                  ol({ children }) {
                    return <ol className="list-decimal list-inside mb-3 space-y-1">{children}</ol>
                  },
                  li({ children }) {
                    return <li className="ml-2">{children}</li>
                  },
                  h1({ children }) {
                    return <h1 className="text-2xl font-bold mb-3 mt-4">{children}</h1>
                  },
                  h2({ children }) {
                    return <h2 className="text-xl font-bold mb-2 mt-3">{children}</h2>
                  },
                  h3({ children }) {
                    return <h3 className="text-lg font-semibold mb-2 mt-2">{children}</h3>
                  },
                  blockquote({ children }) {
                    return (
                      <blockquote className="border-l-4 border-gray-300 dark:border-gray-600 pl-4 italic my-3">
                        {children}
                      </blockquote>
                    )
                  },
                  a({ href, children }) {
                    return (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 underline"
                      >
                        {children}
                      </a>
                    )
                  },
                  table({ children }) {
                    return (
                      <div className="overflow-x-auto my-3">
                        <table className="min-w-full border border-gray-300 dark:border-gray-600">
                          {children}
                        </table>
                      </div>
                    )
                  },
                  th({ children }) {
                    return (
                      <th className="border border-gray-300 dark:border-gray-600 px-4 py-2 bg-gray-100 dark:bg-[#2A2A2A] font-semibold">
                        {children}
                      </th>
                    )
                  },
                  td({ children }) {
                    return (
                      <td className="border border-gray-300 dark:border-gray-600 px-4 py-2">
                        {children}
                      </td>
                    )
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          ) : (
            message.content
          )}
        </div>

        {/* Action Indicators (AI messages only) */}
        {!isUser && message.actions && message.actions.length > 0 && (
          <div className="mt-4 space-y-2">
            {message.actions.map((action, index) => (
              <div
                key={index}
                className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400"
              >
                {action.type === 'search' && <SearchIcon className="h-4 w-4" />}
                {action.type === 'file_edit' && <FileText className="h-4 w-4" />}
                {action.type === 'create' && <FileText className="h-4 w-4" />}
                <span>{action.description}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
