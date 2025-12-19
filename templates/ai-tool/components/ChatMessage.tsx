interface ChatMessageProps {
  role: "user" | "assistant"
  content: string
  timestamp?: Date
}

export default function ChatMessage({ role, content, timestamp }: ChatMessageProps) {
  const isUser = role === "user"

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-4`}>
      <div
        className={`max-w-[70%] rounded-lg px-4 py-3 ${
          isUser
            ? "bg-blue-600 text-white"
            : "bg-gray-200 text-gray-900"
        }`}
      >
        <p className="text-sm whitespace-pre-wrap">{content}</p>
        {timestamp && (
          <p className={`text-xs mt-2 ${isUser ? "text-blue-200" : "text-gray-500"}`}>
            {timestamp.toLocaleTimeString()}
          </p>
        )}
      </div>
    </div>
  )
}
