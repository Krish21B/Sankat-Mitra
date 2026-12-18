import { useState } from "react"
import { Bot, Menu, Send, User, X } from "lucide-react"

const API_URL = ""

const initialMessage = {
  id: 1,
  role: "assistant",
  content:
    "Hello! I am Sankat-Mitra AI. I can help you with disaster-related information, weather concepts, preparedness, shelters, emergency guidance and other supported information.",
}

function ChatbotPage() {
  const [message, setMessage] = useState("")

  const [messages, setMessages] = useState([
    initialMessage,
  ])

  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState("")

  async function handleSend(event) {
    event.preventDefault()

    const trimmedMessage = message.trim()

    if (!trimmedMessage || loading) {
      return
    }

    setError("")
    setMessage("")

    const userMessage = {
      id: Date.now(),
      role: "user",
      content: trimmedMessage,
    }

    const conversationHistory = messages.map((item) => ({
      role: item.role,
      content: item.content,
    }))

    setMessages((current) => [
      ...current,
      userMessage,
    ])

    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: trimmedMessage,
          conversation: conversationHistory,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data?.detail?.message ||
            data?.detail ||
            "Unable to connect to Sankat-Mitra AI."
        )
      }

      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: data.response,
        },
      ])
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to the chatbot."
      )
    } finally {
      setLoading(false)
    }
  }

  function handleNewConversation() {
    setMessages([
      {
        ...initialMessage,
        id: Date.now(),
      },
    ])

    setMessage("")
    setError("")
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 pt-16">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Chatbot sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 mt-16 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:mt-0 lg:translate-x-0 ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Sankat-Mitra
            </p>

            <h1 className="text-lg font-bold text-slate-900">
              AI Assistant
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={handleNewConversation}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <span className="text-lg">+</span>
            New conversation
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Assistant capabilities
          </p>

          <div className="space-y-2">
            {[
              "Disaster preparedness",
              "Weather information",
              "Flood information",
              "Emergency guidance",
              "Shelter information",
              "General assistance",
            ].map((item) => (
              <div
                key={item}
                className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
              >
                {item}
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-200 p-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-700">
              Important
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              AI-generated information is provided for
              assistance. Verify critical emergency
              information with official authorities.
            </p>
          </div>
        </div>
      </aside>

      {/* Main chatbot */}
      <main className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="flex h-16 shrink-0 items-center border-b border-slate-200 bg-white px-4">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="mr-3 rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          >
            <Menu size={21} />
          </button>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Bot size={21} />
            </div>

            <div>
              <h2 className="font-semibold text-slate-900">
                Sankat-Mitra AI
              </h2>

              <p className="text-xs text-slate-500">
                Disaster assistance assistant
              </p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 sm:inline">
              AI Assistant
            </span>

            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </div>
        </header>

        {/* Messages */}
        <section className="flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6">
            {messages.map((item) => {
              const isUser = item.role === "user"

              return (
                <div
                  key={item.id}
                  className={`flex gap-3 ${
                    isUser
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  {!isUser && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                      <Bot size={18} />
                    </div>
                  )}

                  <div
                    className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
                      isUser
                        ? "rounded-br-md bg-blue-600 text-white"
                        : "rounded-bl-md bg-white text-slate-700 shadow-sm ring-1 ring-slate-200"
                    }`}
                  >
                    {item.content}
                  </div>

                  {isUser && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-600">
                      <User size={18} />
                    </div>
                  )}
                </div>
              )
            })}

            {/* Loading */}
            {loading && (
              <div className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <Bot size={18} />
                </div>

                <div className="rounded-2xl rounded-bl-md bg-white px-4 py-3 text-sm text-slate-500 shadow-sm ring-1 ring-slate-200">
                  Sankat-Mitra AI is thinking...
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}
          </div>
        </section>

        {/* Input */}
        <div className="shrink-0 border-t border-slate-200 bg-white">
          <div className="mx-auto w-full max-w-4xl px-4 py-4 sm:px-6">
            <form
              onSubmit={handleSend}
              className="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white p-2 shadow-sm focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100"
            >
              <textarea
                value={message}
                onChange={(event) =>
                  setMessage(event.target.value)
                }
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey
                  ) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                placeholder="Ask Sankat-Mitra anything..."
                rows={1}
                disabled={loading}
                className="max-h-32 min-h-11 flex-1 resize-none border-0 bg-transparent px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 disabled:opacity-50"
              />

              <button
                type="submit"
                disabled={!message.trim() || loading}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send size={18} />
              </button>
            </form>

            <p className="mt-2 text-center text-[11px] text-slate-400">
              Sankat-Mitra AI can make mistakes. Verify
              critical emergency information with official
              authorities.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}

export default ChatbotPage