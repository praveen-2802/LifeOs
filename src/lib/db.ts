import { supabase, type SupabaseClient } from './supabase';
import type { DocumentItem, Reminder } from './types';

function db(): SupabaseClient | null {
  return supabaseConfiguredSafe() ? supabase : null;
}

function supabaseConfiguredSafe(): boolean {
  try {
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    return Boolean(url);
  } catch {
    return false;
  }
}

export async function fetchDocuments(): Promise<DocumentItem[]> {
  const client = db();
  if (!client) return [];
  const { data, error } = await client
    .from('documents')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data ?? []) as DocumentItem[];
}

export async function fetchReminders(): Promise<Reminder[]> {
  const client = db();
  if (!client) return [];
  const { data, error } = await client
    .from('reminders')
    .select('*')
    .order('due_date', { ascending: true })
    .limit(300);
  if (error) throw new Error(error.message);
  return (data ?? []) as Reminder[];
}

export async function insertDocument(payload: {
  name: string;
  file_type: string;
  file_size: number;
  text_content: string | null;
  preview_data: string | null;
  analysis: unknown;
  page_count: number | null;
}): Promise<DocumentItem> {
  const client = db();
  if (!client) throw new Error('Database is not configured.');
  const { data, error } = await client
    .from('documents')
    .insert(payload)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as DocumentItem;
}

export async function deleteDocument(id: string): Promise<void> {
  const client = db();
  if (!client) throw new Error('Database is not configured.');
  const { error } = await client.from('documents').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function insertReminders(
  rows: Array<Omit<Reminder, 'id' | 'created_at' | 'completed_at' | 'status'>>,
): Promise<Reminder[]> {
  const client = db();
  if (!client) throw new Error('Database is not configured.');
  const { data, error } = await client.from('reminders').insert(rows).select();
  if (error) throw new Error(error.message);
  return (data ?? []) as Reminder[];
}

export async function updateReminder(
  id: string,
  patch: Partial<Pick<Reminder, 'status' | 'completed_at' | 'title' | 'notes' | 'due_date' | 'priority'>>,
): Promise<Reminder> {
  const client = db();
  if (!client) throw new Error('Database is not configured.');
  const { data, error } = await client
    .from('reminders')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Reminder;
}

export async function deleteReminder(id: string): Promise<void> {
  const client = db();
  if (!client) throw new Error('Database is not configured.');
  const { error } = await client.from('reminders').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
