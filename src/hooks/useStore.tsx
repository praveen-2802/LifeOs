import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { DocumentItem, Reminder } from '@/lib/types';
import {
  deleteDocument,
  deleteReminder,
  fetchDocuments,
  fetchReminders,
  insertDocument,
  insertReminders,
  updateReminder,
} from '@/lib/db';
import { supabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';

interface AppStore {
  documents: DocumentItem[];
  reminders: Reminder[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addDocument: (doc: DocumentItem) => void;
  removeDocument: (id: string) => Promise<void>;
  addReminders: (rows: Array<Omit<Reminder, 'id' | 'created_at' | 'completed_at' | 'status'>>) => Promise<void>;
  toggleReminder: (id: string) => Promise<void>;
  removeReminder: (id: string) => Promise<void>;
}

const StoreContext = createContext<AppStore | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      setError('Storage is not connected yet, so your data will not be saved.');
      return;
    }
    if (!user) {
      setDocuments([]);
      setReminders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [docs, rems] = await Promise.all([fetchDocuments(), fetchReminders()]);
      setDocuments(docs);
      setReminders(rems);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load your data.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addDocument = useCallback((doc: DocumentItem) => {
    setDocuments((prev) => [doc, ...prev]);
  }, []);

  const removeDocument = useCallback(async (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    try {
      await deleteDocument(id);
    } catch {
      void refresh();
    }
  }, [refresh]);

  const addReminders = useCallback<AppStore['addReminders']>(async (rows) => {
    try {
      const created = await insertReminders(rows);
      setReminders((prev) => [...prev, ...created].sort((a, b) => a.due_date.localeCompare(b.due_date)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save reminders.');
    }
  }, []);

  const toggleReminder = useCallback(async (id: string) => {
    const current = reminders.find((r) => r.id === id);
    if (!current) return;
    const nextStatus = current.status === 'completed' ? 'upcoming' : 'completed';
    setReminders((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status: nextStatus, completed_at: nextStatus === 'completed' ? new Date().toISOString() : null }
          : r,
      ),
    );
    try {
      await updateReminder(id, {
        status: nextStatus,
        completed_at: nextStatus === 'completed' ? new Date().toISOString() : null,
      });
    } catch {
      void refresh();
    }
  }, [reminders, refresh]);

  const removeReminder = useCallback(async (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
    try {
      await deleteReminder(id);
    } catch {
      void refresh();
    }
  }, [refresh]);

  const store = useMemo<AppStore>(
    () => ({
      documents,
      reminders,
      loading,
      error,
      refresh,
      addDocument,
      removeDocument,
      addReminders,
      toggleReminder,
      removeReminder,
    }),
    [documents, reminders, loading, error, refresh, addDocument, removeDocument, addReminders, toggleReminder, removeReminder],
  );

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): AppStore {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within AppStoreProvider');
  return ctx;
}
