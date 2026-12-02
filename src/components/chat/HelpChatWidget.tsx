import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bot, MessageCircle, Send, X, Sparkles } from 'lucide-react';
import { useChat } from '@/hooks/useChat';
import { GREETING, HELP_TOPICS } from '@/lib/helpKnowledge';

export function HelpChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const { messages, send, sending, engine } = useChat(GREETING);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const submit = async (text: string) => {
    if (!text.trim() || sending) return;
    setInput('');
    await send(text);
  };

  const showSuggestions = messages.length <= 1;

  return (
    <>
      {/* Floating button */}
      <motion.button
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.94 }}
        aria-label={open ? 'Close help chat' : 'Open help chat'}
        className="fixed bottom-5 right-5 z-40 w-13 h-13 md:w-14 md:h-14 rounded-full bg-sage-500 text-white shadow-modal flex items-center justify-center cursor-pointer"
        style={{ width: 56, height: 56 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={open ? 'x' : 'chat'}
            initial={{ opacity: 0, rotate: -30, scale: 0.6 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 30, scale: 0.6 }}
            transition={{ duration: 0.18 }}
            className="flex"
          >
            {open ? <X size={22} /> : <MessageCircle size={22} />}
          </motion.span>
        </AnimatePresence>
        {!open && (
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-champagne-300 border-2 border-ivory" />
        )}
      </motion.button>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="fixed bottom-20 right-4 md:right-5 z-40 w-[calc(100vw-2rem)] sm:w-96 bg-card border border-line rounded-2xl shadow-modal overflow-hidden flex flex-col"
            style={{ height: 'min(560px, calc(100vh - 7rem))' }}
            role="dialog"
            aria-label="LifeOS Help Assistant"
          >
            {/* Header */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-line bg-card shrink-0">
              <div className="w-9 h-9 rounded-xl bg-sage-100 border border-sage-200 text-sage-700 flex items-center justify-center">
                <Bot size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-heading font-bold text-sm text-ink">LifeOS Help Assistant</p>
                <p className="text-[11px] text-ink-soft flex items-center gap-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${engine === 'local' ? 'bg-champagne-400' : 'bg-ok'}`} />
                  {engine === 'local' ? 'Guided help' : 'AI assistant'}
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-ink-soft hover:bg-mist hover:text-ink transition-colors cursor-pointer"
                aria-label="Close chat"
              >
                <X size={17} />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-sage-500 text-white rounded-br-md'
                        : 'bg-mist border border-line text-ink rounded-bl-md'
                    }`}
                  >
                    {m.content}
                  </div>
                </motion.div>
              ))}

              {sending && (
                <div className="flex justify-start">
                  <div className="bg-mist border border-line rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-1.5">
                    {[0, 1, 2].map((d) => (
                      <motion.span
                        key={d}
                        className="w-1.5 h-1.5 rounded-full bg-sage-400"
                        animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                        transition={{ repeat: Infinity, duration: 0.9, delay: d * 0.15 }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {showSuggestions && !sending && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="pt-1">
                  <p className="text-[11px] font-semibold text-ink-faint mb-2 flex items-center gap-1">
                    <Sparkles size={11} />
                    Try asking
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {HELP_TOPICS.slice(0, 4).map((t) => (
                      <button
                        key={t.title}
                        onClick={() => void submit(t.title)}
                        className="text-xs px-3 py-1.5 rounded-full bg-mist border border-line text-ink-soft hover:text-ink hover:border-sage-300 transition-colors cursor-pointer"
                      >
                        {t.title}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submit(input);
              }}
              className="border-t border-line p-3 flex items-center gap-2 shrink-0 bg-card"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about using LifeOS…"
                className="flex-1 h-10 px-3.5 rounded-xl bg-ivory border border-line text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-sage-200 focus:border-sage-300"
                aria-label="Type your question"
              />
              <motion.button
                type="submit"
                whileTap={{ scale: 0.9 }}
                disabled={!input.trim() || sending}
                aria-label="Send message"
                className="w-10 h-10 rounded-xl bg-sage-500 text-white flex items-center justify-center disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:bg-sage-600 transition-colors"
              >
                <Send size={16} />
              </motion.button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
