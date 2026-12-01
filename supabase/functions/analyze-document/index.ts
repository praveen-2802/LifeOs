// LifeOS edge function: analyze-document
// Secure server-side AI analysis. The provider API key lives in edge function
// secrets and is never exposed to the client. Until an AI secret (e.g.
// OPENAI_API_KEY) is configured, this function reports
// `provider: "not_configured"` and the app falls back to local analysis.

import { corsHeaders } from '../_shared/cors.ts';

interface AnalyzeRequest {
  text?: string;
  fileName?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('OPENAI_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: 'AI provider is not configured on the server yet.',
          provider: 'not_configured',
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const { text, fileName } = (await req.json()) as AnalyzeRequest;
    if (!text || typeof text !== 'string' || text.length < 20) {
      return new Response(
        JSON.stringify({ error: 'Provide at least 20 characters of document text.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const truncated = text.slice(0, 24000);

    const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are LifeOS document intelligence. Analyze the document and reply ONLY with JSON matching: {"documentType":string,"category":"Identity"|"Financial"|"Legal"|"Medical"|"Education"|"Government"|"Business"|"Other","docTitle":string,"organization":string|null,"confidence":number,"summary":string,"plainExplanation":string,"keyPoints":string[],"keyDates":[{"date":"YYYY-MM-DD","label":string}],"actionItems":[{"text":string,"priority":"low"|"medium"|"high"}],"suggestedReminders":[{"title":string,"dueDate":"YYYY-MM-DD","priority":"low"|"medium"|"high","notes":string,"kind":"Payment"|"Expiry"|"Appointment"|"Examination"|"Deadline"|"Follow-up"}],"extractedFields":[{"label":string,"value":string,"sensitive":boolean}],"warnings":string[]}. Mask sensitive identity numbers (PAN, Aadhaar, passport, licence) to their last 4 characters. Do not invent information not present in the text.',
          },
          {
            role: 'user',
            content: `File name: ${fileName ?? 'unknown'}\n\nDocument text:\n${truncated}`,
          },
        ],
      }),
    });

    if (!aiResponse.ok) {
      return new Response(
        JSON.stringify({ error: `AI provider returned ${aiResponse.status}` }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const payload = await aiResponse.json();
    const parsed = JSON.parse(payload.choices?.[0]?.message?.content ?? '{}');

    return new Response(
      JSON.stringify({ ...parsed, engine: 'external' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Analysis failed.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
