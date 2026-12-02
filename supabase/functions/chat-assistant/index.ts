// LifeOS edge function: chat-assistant
// Answers user questions about how to use LifeOS. Uses the server-side
// OPENAI_API_KEY secret; never exposes the key to the client.

import { corsHeaders } from '../_shared/cors.ts';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatRequest {
  messages?: ChatMessage[];
}

const SYSTEM_PROMPT = `You are the LifeOS Help Assistant. LifeOS is a document intelligence and smart reminder app.

What LifeOS does:
- Users upload PDF, PNG, JPG, JPEG, DOCX or TXT files (max 25 MB).
- The app identifies the document type (PAN card, Aadhaar card, passport, driving licence, voter ID, bank statement, invoice, receipt, bill, college/examination notices, certificates, contracts, agreements, insurance, medical reports, appointment letters, government notices, business documents).
- It extracts key details, produces a plain-language summary, finds dates and action items, and shows potential warnings.
- Sensitive identity numbers (PAN, Aadhaar, passport, licence) are masked by default; users can tap Reveal to unmask temporarily. Full numbers are not stored.
- Users can approve suggested reminders with lead times of 7/3/1/0 days before the due date.
- Pages: Dashboard (overview, stats, quick upload), Upload & Analyze, My Documents (search, preview, delete), Smart Reminders (complete/undo/delete/filter), Calendar (month view, dots for reminders, day panel), History (activity timeline), Settings (preferences).
- Data is stored in a secure cloud database with row-level security.

Answer ONLY questions about using LifeOS, documents, reminders, or the user's data. Be concise, friendly, and specific (mention which page or button to use). If asked something unrelated, briefly redirect to LifeOS topics. Keep replies under 120 words.`;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('OPENAI_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'AI provider is not configured on the server.', provider: 'not_configured' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const { messages } = (await req.json()) as ChatRequest;
    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No messages provided.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Keep only the last 12 messages and cap total size
    const trimmed = messages.slice(-12).map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content).slice(0, 2000),
    }));

    const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...trimmed],
        max_tokens: 300,
        temperature: 0.4,
      }),
    });

    if (!aiResponse.ok) {
      return new Response(
        JSON.stringify({ error: `AI provider returned ${aiResponse.status}` }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const payload = await aiResponse.json();
    const reply = payload.choices?.[0]?.message?.content;
    if (typeof reply !== 'string' || !reply.trim()) {
      return new Response(
        JSON.stringify({ error: 'Empty reply from AI provider.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    return new Response(JSON.stringify({ reply: reply.trim(), engine: 'external' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Chat failed.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
