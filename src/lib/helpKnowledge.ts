import type { Analysis } from './types';

export interface HelpTopic {
  keywords: RegExp;
  title: string;
  answer: string;
}

export const HELP_TOPICS: HelpTopic[] = [
  {
    keywords: /upload|add (a )?document|file|pdf|image|docx|scan/i,
    title: 'Uploading documents',
    answer:
      'Go to "Upload & Analyze" (or use the upload card on the Dashboard), drag files in or tap "Browse files". Supported: PDF, PNG, JPG, JPEG, DOCX and TXT, up to 25 MB each. You can select several files at once. LifeOS reads the file, identifies what it is, and shows the analysis when done.',
  },
  {
    keywords: /document type|identif|pan|aadhaar|aadhar|passport|licen[cs]e|voter/i,
    title: 'Document identification',
    answer:
      'LifeOS identifies your document automatically from its text and OCR — for example PAN card, Aadhaar card, passport, driving licence, voter ID, invoices, receipts, bills, notices, contracts, insurance and medical reports. You will see the type, category, confidence and issuing organization on the result card. If it guessed wrong, tap "Correct type" to fix it.',
  },
  {
    keywords: /mask|sensitive|privacy|secure|pan number|aadhaar number|reveal/i,
    title: 'Privacy & masking',
    answer:
      'Sensitive identity numbers are masked by default (shown as bullets with the last few digits). Tap "Reveal" to unmask one temporarily. The full numbers are never stored in the database, and your API keys never touch the browser. Only extracted text and analysis results are saved.',
  },
  {
    keywords: /reminder|notif|alert|deadline|due/i,
    title: 'Reminders',
    answer:
      'After analysis, LifeOS suggests reminders for deadlines it finds. Pick a lead time (7 days, 3 days, 1 day before or on the due date) and tap "Add" to approve it — nothing is added without your confirmation. You can also create reminders manually on the Smart Reminders page with the "New reminder" button, and mark them complete or delete them there.',
  },
  {
    keywords: /calendar|month|schedule/i,
    title: 'Calendar',
    answer:
      'The Calendar page shows a month view with colored dots on days that have reminders (red for high priority or overdue, champagne for medium, sage for low). Tap any day to see its reminders in the side panel, and use "Add" to create a reminder for that day. Arrows or "Today" navigate between months.',
  },
  {
    keywords: /dashboard|stats|statis|overview|home/i,
    title: 'Dashboard',
    answer:
      'The Dashboard is your overview: drag-and-drop quick upload, animated stats (documents, upcoming, overdue, completed), your next reminders, recent documents and quick actions. Tap any stat card to jump to that page.',
  },
  {
    keywords: /search|find|filter/i,
    title: 'Searching',
      answer:
      'My Documents and History have a search box in the top bar. Documents are matched by file name, document type and their extracted content, so you can search for a word that was inside a document. Smart Reminders has its own search plus filters for all, overdue and completed.',
  },
  {
    keywords: /delete|remove/i,
    title: 'Deleting items',
    answer:
      'On My Documents, open a document card and tap "Delete" (its reminders are kept). On Smart Reminders, use the "Delete" link on any reminder row. Both ask for confirmation where needed.',
  },
  {
    keywords: /ai|analysis|summ|extract|how does.*work|engine/i,
    title: 'How analysis works',
    answer:
      'LifeOS extracts text from your file (parsing for PDF/DOCX/TXT, OCR for images), then analyzes it: document type, summary in plain language, key details, dates, action items and warnings. When the AI service is available, analysis runs through a secure server connection (shown as "AI provider analysis"); otherwise an on-device analyzer is used (shown as "On-device analysis").',
  },
  {
    keywords: /data|storage|database|saved|backup|cloud/i,
    title: 'Where data is stored',
    answer:
      'Your documents and reminders are saved in a secure cloud database with row-level security, so they persist between visits. The Settings page shows storage status and lets you refresh your data.',
  },
];

export function localHelpAnswer(question: string): string {
  const matches = HELP_TOPICS.filter((t) => t.keywords.test(question));
  if (matches.length) {
    return matches
      .slice(0, 2)
      .map((m) => m.answer)
      .join('\n\n');
  }
  return (
    'I can help with using LifeOS: uploading and analyzing documents, document identification, ' +
    'reminders, the calendar, searching, privacy and where your data is stored. Try asking ' +
    '"How do I upload a document?" or "How do reminders work?"'
  );
}

export const GREETING =
  'Hi! I am the LifeOS Help Assistant. Ask me anything about using the app — uploading documents, how analysis works, reminders, the calendar, or your data.';

export type { Analysis };
