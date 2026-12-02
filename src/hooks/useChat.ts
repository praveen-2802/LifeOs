import { useCallback, useState } from 'react';
import { localHelpAnswer } from '@/lib/helpKnowledge';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface UseChatResult {
  messages: ChatMessage[];
  send: (text: string) => Promise<void>;
  sending: boolean;
  engine: 'external' | 'local' | null;
}

export function useChat(initialGreeting: string): UseChatResult {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: initialGreeting },
  ]);
  const [sending, setSending] = useState(false);
  const [engine, setEngine] = useState<'external' | 'local' | null>(null);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || sending) return;

      const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
      setMessages(nextMessages);
      setSending(true);

      try {
        const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
        const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

        if (url && key) {
          const response = await fetch(`${url}/functions/v1/chat-assistant`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${key}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ messages: nextMessages.slice(-12) }),
          });

          if (response.ok) {
            const data = await response.json();
            if (typeof data.reply === 'string' && data.reply.trim()) {
              setEngine('external');
              setMessages([...nextMessages, { role: 'assistant', content: data.reply.trim() }]);
              setSending(false);
              return;
            }
          }
        }

        setEngine('local');
        setMessages([...nextMessages, { role: 'assistant', content: localHelpAnswer(trimmed) }]);
      } catch {
        setEngine('local');
        setMessages([...nextMessages, { role: 'assistant', content: localHelpAnswer(trimmed) }]);
      } finally {
        setSending(false);
      }
    },
    [messages, sending],
  );

  return { messages, send, sending, engine };
}
