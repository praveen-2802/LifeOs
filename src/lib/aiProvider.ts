import type { Analysis } from './types';

export type AiEngine = 'local' | 'external';

export interface AiProvider {
  readonly name: string;
  readonly engine: AiEngine;
  isConfigured(): boolean;
  analyze(text: string, fileName: string): Promise<Analysis>;
}

/**
 * External AI provider — routes through the LifeOS edge function so the API
 * key never reaches the browser. The edge function must be deployed with an
 * AI provider secret configured; otherwise isConfigured() reports false and
 * the app falls back to local analysis.
 */
export class ExternalAiProvider implements AiProvider {
  readonly name = 'External AI (edge function)';
  readonly engine: AiEngine = 'external';

  private url: string;
  private anonKey: string;

  constructor(url: string, anonKey: string) {
    this.url = url;
    this.anonKey = anonKey;
  }

  isConfigured(): boolean {
    return Boolean(this.url);
  }

  async analyze(text: string, fileName: string): Promise<Analysis> {
    const response = await fetch(`${this.url}/functions/v1/analyze-document`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.anonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text, fileName }),
    });
    if (!response.ok) {
      throw new Error(`AI service returned ${response.status}`);
    }
    const data = await response.json();
    if (!data || typeof data.summary !== 'string' || !Array.isArray(data.keyPoints)) {
      throw new Error('AI service returned an unexpected response shape.');
    }
    return data as Analysis;
  }
}

/**
 * Local provider — deterministic, on-device analysis. Always available.
 */
export class LocalAiProvider implements AiProvider {
  readonly name = 'Local analysis (on-device)';
  readonly engine: AiEngine = 'local';

  private analyzeFn: (text: string, fileName: string) => Analysis;

  constructor(analyzeFn: (text: string, fileName: string) => Analysis) {
    this.analyzeFn = analyzeFn;
  }

  isConfigured(): boolean {
    return true;
  }

  async analyze(text: string, fileName: string): Promise<Analysis> {
    return this.analyzeFn(text, fileName);
  }
}

export function resolveProvider(externalUrl?: string, externalKey?: string): AiProvider {
  if (externalUrl && externalKey) {
    const external = new ExternalAiProvider(externalUrl, externalKey);
    if (external.isConfigured()) return external;
  }
  return null as unknown as AiProvider; // resolved by caller with local fallback
}

export function createProviderChain(localAnalyze: (t: string, f: string) => Analysis): AiProvider {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  const configured = import.meta.env.VITE_LIFEOS_EXTERNAL_AI === 'true';

  if (configured && url && key) {
    const external = new ExternalAiProvider(url, key);
    if (external.isConfigured()) return external;
  }
  return new LocalAiProvider(localAnalyze);
}
