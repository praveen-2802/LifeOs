import type { ActionItem, Analysis, KeyDate, Priority, SuggestedReminder } from './types';
import { toIsoDate } from './types';
import { cleanText, sentences, allDatesWithContext } from './textUtils';
import { identifyDocument } from './identify';

const URGENT_WORDS = /\b(urgent|immediately|asap|final notice|overdue|deadline|no later than|expire[sd]?|last day|must be|required by)\b/i;
const HIGH_WORDS = /\b(due|payment|submit|renew|pay|deadline|respond|confirm|schedule|complete)\b/i;

const ACTION_VERBS = /\b(pay|submit|sign|review|renew|schedule|complete|send|reply|respond|confirm|register|file|return|call|contact|arrange|book|attend|bring|provide|update|cancel|apply|upload|verify)\b/i;

const PAYMENT_CONTEXT = /\b(due date|payment due|pay by|last date to pay|amount due|fee|installment|premium)\b/i;
const EXPIRY_CONTEXT = /\b(expir|valid (?:until|till|up to)|renewal due|lapse)\b/i;
const APPOINTMENT_CONTEXT = /\b(appointment|scheduled on|consultation|meeting (?:is|on)|interview (?:is|on))\b/i;
const EXAM_CONTEXT = /\b(examination|exam (?:date|starts)|timetable|test date)\b/i;
const SUBMIT_CONTEXT = /\b(submi(t|ssion)|apply by|register by|on or before|last date)\b/i;

const WARNING_PATTERNS: Array<[RegExp, string]> = [
  [/\blate fee\b|\bpenalty\b|\binterest will be charged\b/i, 'Late fees or penalties may apply if deadlines are missed.'],
  [/\bfinal notice\b|\blegal action\b|\bwithout further notice\b/i, 'This document mentions possible legal action.'],
  [/\bexpire[sd]?\b|\bno longer valid\b/i, 'Something in this document has or will expire — check the dates.'],
  [/\bcancel(?:l?ation)?\b/i, 'Cancellation terms are mentioned in this document.'],
  [/\bnon-?refundable\b/i, 'A non-refundable condition is mentioned.'],
  [/\boverdue\b/i, 'The document references overdue amounts.'],
];

function scoreSentence(s: string): number {
  let score = 0;
  const words = s.toLowerCase().split(/\W+/);
  const wc = words.length;
  if (/\b(must|shall|required|important|please note|note that|deadline|due|agree|total|summary|conclusion|purpose)\b/.test(s.toLowerCase())) score += 3;
  if (/\$\s?\d|₹|usd|\beur\b|amount|percent|%/.test(s)) score += 2;
  if (/\b\d{4}-\d{2}-\d{2}|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b|january|february|march|april|may|june|july|august|september|october|november|december/i.test(s)) score += 2;
  if (wc > 8 && wc < 45) score += 2;
  if (s.length > 200) score -= 1;
  return score;
}

function extractWarnings(text: string, identifyWarnings: string[]): string[] {
  const found = identifyWarnings.map((w) => w);
  for (const [re, warning] of WARNING_PATTERNS) {
    if (re.test(text) && !found.includes(warning)) found.push(warning);
  }
  return found;
}

function detectEventKind(label: string, text: string): SuggestedReminder['kind'] {
  const hay = `${label} ${text}`;
  if (EXPIRY_CONTEXT.test(hay)) return 'Expiry';
  if (PAYMENT_CONTEXT.test(hay)) return 'Payment';
  if (EXAM_CONTEXT.test(hay)) return 'Examination';
  if (APPOINTMENT_CONTEXT.test(hay)) return 'Appointment';
  if (SUBMIT_CONTEXT.test(hay)) return 'Deadline';
  return 'Follow-up';
}

function extractActionItems(text: string): ActionItem[] {
  const items: ActionItem[] = [];
  const seen = new Set<string>();

  for (const s of sentences(text)) {
    if (!ACTION_VERBS.test(s)) continue;
    if (seen.has(s)) continue;
    seen.add(s);
    let priority: Priority = 'low';
    if (URGENT_WORDS.test(s)) priority = 'high';
    else if (HIGH_WORDS.test(s)) priority = 'medium';
    const trimmed = s.length > 140 ? `${s.slice(0, 137)}…` : s;
    items.push({ text: trimmed, priority });
    if (items.length >= 6) break;
  }
  return items;
}

function shiftDate(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

function suggestReminders(
  keyDates: KeyDate[],
  actionItems: ActionItem[],
  docType: string,
): SuggestedReminder[] {
  const suggestions: SuggestedReminder[] = [];
  const now = new Date();
  const cutoff = new Date(now.getTime() + 86400000 * 730); // ignore dates > 2y out
  const past = new Date(now.getTime() - 86400000 * 30); // ignore dates > 30d past

  for (const d of keyDates.slice(0, 6)) {
    const due = new Date(`${d.date}T00:00:00`);
    if (due > cutoff || due < past) continue;
    const kind = detectEventKind(d.label, '');
    const label = d.label.length > 60 ? `${d.label.slice(0, 57)}…` : d.label;
    suggestions.push({
      title:
        kind === 'Expiry'
          ? `Renew before expiry (${docType})`
          : kind === 'Payment'
            ? `Payment due (${docType})`
            : `Important date in ${docType}`,
      dueDate: d.date,
      eventDate: d.date,
      priority: URGENT_WORDS.test(d.label) ? 'high' : 'medium',
      notes: label,
      kind,
    });
    if (suggestions.length >= 5) break;
  }

  // Action items without a matching date-based suggestion get a follow-up
  if (suggestions.length === 0) {
    for (const a of actionItems.slice(0, 3)) {
      const lead = a.priority === 'high' ? 3 : a.priority === 'medium' ? 7 : 14;
      suggestions.push({
        title: a.text.length > 70 ? `${a.text.slice(0, 67)}…` : a.text,
        dueDate: shiftDate(toIsoDate(now), lead),
        eventDate: shiftDate(toIsoDate(now), lead),
        priority: a.priority,
        notes: `Action item from your ${docType}.`,
        kind: 'Follow-up',
      });
    }
  }

  return suggestions;
}

export function analyzeDocument(rawText: string, fileName: string): Analysis {
  const text = cleanText(rawText);
  const identification = identifyDocument(text, fileName);

  if (text.length < 40) {
    return {
      documentType: identification.type,
      summary: 'Not enough readable text was found in this document to produce a meaningful analysis. It may be a scanned image without recognizable text.',
      plainExplanation: 'We could not extract enough text from this file. If it is a photo or scan, try uploading a clearer, well-lit version.',
      keyPoints: [],
      keyDates: [],
      actionItems: [],
      suggestedReminders: [],
      sentiment: 'neutral',
      readingMinutes: 0,
      category: identification.category,
      docTitle: identification.docTitle ?? undefined,
      organization: identification.organization ?? undefined,
      confidence: identification.confidence,
      engine: 'local',
      extractedFields: identification.fields,
      warnings: identification.fields.length
        ? identification.warnings
        : [...identification.warnings, 'OCR found little or no text — identification may be inaccurate.'],
    };
  }

  const docType = identification.type;
  const sents = sentences(text);

  const ranked = [...sents]
    .map((s, i) => ({ s, score: scoreSentence(s) + (i < 3 ? 2 : 0), i }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .sort((a, b) => a.i - b.i);

  const summary = ranked.length
    ? ranked.map((r) => r.s).join(' ').slice(0, 600)
    : text.slice(0, 500);

  const keyPoints = ranked.map((r) => {
    const point = r.s.length > 130 ? `${r.s.slice(0, 127)}…` : r.s;
    return point;
  });

  const dated = allDatesWithContext(text);
  const keyDates: KeyDate[] = dated.slice(0, 8).map((d) => ({ date: d.date, label: d.context }));
  const actionItems = extractActionItems(text);
  const suggestedReminders = suggestReminders(keyDates, actionItems, docType);

  const wordCount = text.split(/\s+/).length;
  const sentiment: Analysis['sentiment'] = URGENT_WORDS.test(text)
    ? 'urgent'
    : /\b(thank you|congratulations|welcome|approved|successfully|pleased)\b/i.test(text)
      ? 'positive'
      : 'neutral';

  const plainExplanation = `This looks like a ${docType.toLowerCase()} (${identification.category} category), identified from "${fileName}" with ${Math.round((identification.confidence ?? 0) * 100)}% confidence. It contains about ${wordCount.toLocaleString()} words. ${
    keyDates.length
      ? `We found ${keyDates.length} important date${keyDates.length > 1 ? 's' : ''} you may want to keep track of.`
      : 'We did not find any obvious dates or deadlines in it.'
  } ${
    actionItems.length
      ? `There ${actionItems.length === 1 ? 'is' : 'are'} ${actionItems.length} thing${actionItems.length === 1 ? '' : 's'} that look like they may need your action.`
      : 'Nothing seems to require immediate action.'
  }${
    identification.organization ? ` It appears to be issued by ${identification.organization}.` : ''
  }`;

  return {
    documentType: docType,
    summary,
    plainExplanation,
    keyPoints,
    keyDates,
    actionItems,
    suggestedReminders,
    sentiment,
    readingMinutes: Math.max(1, Math.round(wordCount / 220)),
    category: identification.category,
    docTitle: identification.docTitle ?? undefined,
    organization: identification.organization ?? undefined,
    confidence: identification.confidence,
    engine: 'local',
    extractedFields: identification.fields,
    warnings: extractWarnings(text, identification.warnings),
  };
}

export { maskEvery4 } from './identify';
