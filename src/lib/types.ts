export type DocKind = 'pdf' | 'docx' | 'txt' | 'image';
export type AnalysisStatus = 'analyzing' | 'ready' | 'failed';
export type Priority = 'low' | 'medium' | 'high';
export type ReminderStatus = 'upcoming' | 'completed';

export interface KeyDate {
  date: string;
  label: string;
}

export interface ActionItem {
  text: string;
  priority: Priority;
}

export interface SuggestedReminder {
  title: string;
  dueDate: string;
  priority: Priority;
  notes?: string;
  kind?: 'Payment' | 'Expiry' | 'Appointment' | 'Examination' | 'Deadline' | 'Follow-up';
  /** The original event date the reminder is based on (before any lead time). */
  eventDate?: string;
}

export type DocumentCategory =
  | 'Identity'
  | 'Financial'
  | 'Legal'
  | 'Medical'
  | 'Education'
  | 'Government'
  | 'Business'
  | 'Other';

export interface ExtractedField {
  label: string;
  value: string;
  sensitive?: boolean;
  storedMasked?: boolean;
}

export interface Analysis {
  documentType: string;
  summary: string;
  plainExplanation: string;
  keyPoints: string[];
  keyDates: KeyDate[];
  actionItems: ActionItem[];
  suggestedReminders: SuggestedReminder[];
  sentiment: 'positive' | 'neutral' | 'urgent';
  readingMinutes: number;
  category?: DocumentCategory;
  docTitle?: string;
  organization?: string | null;
  confidence?: number;
  engine?: 'local' | 'external';
  extractedFields?: ExtractedField[];
  warnings?: string[];
}

export interface DocumentItem {
  id: string;
  name: string;
  file_type: string;
  file_size: number;
  text_content: string | null;
  preview_data: string | null;
  analysis: Analysis | null;
  page_count: number | null;
  created_at: string;
}

export interface Reminder {
  id: string;
  document_id: string | null;
  title: string;
  notes: string | null;
  due_date: string;
  priority: Priority;
  status: ReminderStatus;
  completed_at: string | null;
  created_at: string;
}

export interface DocumentWithReminder extends DocumentItem {
  reminders?: Reminder[];
}

export function fileKind(fileName: string, mime: string): DocKind | null {
  const ext = fileName.toLowerCase().split('.').pop() ?? '';
  if (ext === 'pdf' || mime === 'application/pdf') return 'pdf';
  if (ext === 'docx') return 'docx';
  if (ext === 'txt' || ext === 'md' || mime.startsWith('text/')) return 'txt';
  if (['png', 'jpg', 'jpeg'].includes(ext) || mime.startsWith('image/')) return 'image';
  return null;
}

export function prettyFileType(doc: Pick<DocumentItem, 'file_type'>): string {
  switch (doc.file_type) {
    case 'pdf': return 'PDF';
    case 'docx': return 'Word';
    case 'txt': return 'Text';
    case 'image': return 'Image';
    default: return doc.file_type.toUpperCase();
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(iso);
}

export function daysUntil(dateIso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${dateIso}T00:00:00`);
  return Math.round((due.getTime() - today.getTime()) / 86400000);
}

export function dueLabel(dateIso: string): string {
  const d = daysUntil(dateIso);
  if (d < -1) return `${-d} days overdue`;
  if (d === -1) return 'Yesterday';
  if (d === 0) return 'Due today';
  if (d === 1) return 'Due tomorrow';
  if (d < 7) return `Due in ${d} days`;
  return formatDate(dateIso);
}

export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function toIsoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function shiftDate(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}
