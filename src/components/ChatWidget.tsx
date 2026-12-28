import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Loader2, MessageSquare, RotateCcw, Send, X } from 'lucide-react';
import { CHAT_STARTERS } from '../data/deawContent';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface ChatWidgetProps {
  open: boolean;
  onToggle: (nextOpen: boolean) => void;
}

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Hello! Welcome to DEAW. Are you interested in a website, AI integration, or workflow solutions?',
};

export function ChatWidget({ open, onToggle }: ChatWidgetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);

  const logEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [open, messages, loading]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onToggle(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onToggle]);

  async function sendText(rawText: string, appendUserMessage = true) {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    setError('');
    setLastFailedText(null);
    setInput('');

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextConversation = appendUserMessage ? [...messages, userMsg] : messages;
    if (appendUserMessage) {
      setMessages(nextConversation);
    }

    setLoading(true);
    try {
      const apiMessages = nextConversation
        .filter((m) => m.id !== 'welcome')
        .map(({ role, text }) => ({ role, text }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Could not get a response right now. Please try again.');
        setLastFailedText(trimmed);
        return;
      }

      const replyText = typeof data?.reply === 'string' ? data.reply.trim() : '';
      if (!replyText) {
        setError('Received an empty response. Please try again.');
        setLastFailedText(trimmed);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: replyText,
        },
      ]);
    } catch {
      setError('Unable to reach the assistant. Please check your connection and try again.');
      setLastFailedText(trimmed);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendText(input, true);
  }

  function handleReset() {
    setMessages([INITIAL_MESSAGE]);
    setError('');
    setLastFailedText(null);
    setInput('');
    inputRef.current?.focus();
  }

  const showStarters = messages.length === 1 && !loading;

  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end sm:right-6 sm:bottom-6">
      {open && (
        <section
          aria-label="DEAW Website Assistant"
          className="mb-3 flex h-[430px] max-h-[calc(100vh-120px)] w-[calc(100vw-2rem)] max-w-[340px] flex-col overflow-hidden rounded-xl border border-line-strong bg-white shadow-xl shadow-slate-900/15"
        >
          <div className="flex items-center justify-between border-b-2 border-cyan-accent bg-[#0F172A] px-4 py-3 text-white">
            <div className="min-w-0">
              <p className="font-display text-[14px] font-semibold leading-tight truncate">
                DEAW Website Assistant
              </p>
              <p className="text-[11px] text-[#7DD3FC] truncate">
                Ask about services, projects, or quotes
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                aria-label="Reset conversation"
                onClick={handleReset}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Close chat assistant"
                onClick={() => onToggle(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 bg-white px-4 py-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-[13px] leading-[1.55] whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-crimson text-white'
                      : 'border border-line bg-band text-ink'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {showStarters && (
              <div className="flex flex-col items-start gap-2 pt-1">
                {CHAT_STARTERS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => void sendText(starter, true)}
                    className="rounded-md border border-line-strong bg-white px-3 py-1.5 text-left text-[12px] font-medium text-ink transition-colors hover:border-cyan-accent hover:text-cyan-text cursor-pointer"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-lg border border-line bg-band px-3.5 py-2.5 text-[13px] text-cyan-text">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            {error && (
              <div
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[12px] text-red-800"
                role="alert"
              >
                <p>{error}</p>
                {lastFailedText && (
                  <button
                    type="button"
                    onClick={() => void sendText(lastFailedText, false)}
                    className="mt-1.5 font-medium underline underline-offset-2 cursor-pointer"
                  >
                    Try again
                  </button>
                )}
              </div>
            )}

            <div ref={logEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-line bg-white p-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              aria-label="Ask DEAW a question"
              disabled={loading}
              className="min-w-0 flex-1 rounded-md border border-line-strong bg-white px-3 py-2 text-[13px] text-ink placeholder:text-ink-subtle/80 focus:border-cyan-accent focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={loading || !input.trim()}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-crimson text-white transition-colors hover:bg-crimson-hover disabled:opacity-45 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => onToggle(!open)}
        aria-expanded={open}
        aria-label={open ? 'Close DEAW assistant' : 'Chat with DEAW'}
        className="inline-flex h-12 items-center gap-2 rounded-full border border-cyan-accent/40 bg-[#0F172A] px-4 text-[13px] font-medium text-white shadow-lg shadow-slate-900/20 transition-colors duration-150 hover:bg-[#1E293B] whitespace-nowrap cursor-pointer"
      >
        {open ? (
          <X className="h-4 w-4 text-[#7DD3FC]" aria-hidden="true" />
        ) : (
          <MessageSquare className="h-4 w-4 text-[#7DD3FC]" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">{open ? 'Close' : 'Chat with DEAW'}</span>
      </button>
    </div>
  );
}
