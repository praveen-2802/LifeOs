import { useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { BellRing, Plus, Search } from 'lucide-react';
import { useStore } from '@/hooks/useStore';
import { Card, EmptyState } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ReminderRow } from '@/components/reminders/ReminderRow';
import { SearchInput } from '@/components/layout/Chrome';
import { todayIso, daysUntil, type Priority } from '@/lib/types';

function NewReminderForm({
  documentOptions,
  onSubmit,
}: {
  documentOptions: Array<{ id: string; name: string }>;
  onSubmit: (data: {
    title: string;
    notes: string | null;
    due_date: string;
    priority: Priority;
    document_id: string | null;
  }) => void;
}) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [docId, setDocId] = useState('');
  const [notes, setNotes] = useState('');

  const valid = title.trim() && dueDate;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSubmit({
          title: title.trim(),
          notes: notes.trim() || null,
          due_date: dueDate,
          priority,
          document_id: docId || null,
        });
      }}
      className="space-y-4"
    >
      <div>
        <label className="text-xs font-semibold text-ink-soft block mb-1.5" htmlFor="rem-title">What should we remind you about?</label>
        <input
          id="rem-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Pay electricity bill"
          className="w-full h-10 px-3.5 rounded-xl bg-ivory border border-line text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-sage-200 focus:border-sage-300"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-ink-soft block mb-1.5" htmlFor="rem-date">Due date</label>
          <input
            id="rem-date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-ivory border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-sage-200 focus:border-sage-300"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-ink-soft block mb-1.5" htmlFor="rem-prio">Priority</label>
          <select
            id="rem-prio"
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
            className="w-full h-10 px-3 rounded-xl bg-ivory border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-sage-200 focus:border-sage-300 cursor-pointer"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      </div>
      <div>
        <label className="text-xs font-semibold text-ink-soft block mb-1.5" htmlFor="rem-doc">Linked document (optional)</label>
        <select
          id="rem-doc"
          value={docId}
          onChange={(e) => setDocId(e.target.value)}
          className="w-full h-10 px-3 rounded-xl bg-ivory border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-sage-200 focus:border-sage-300 cursor-pointer"
        >
          <option value="">None</option>
          {documentOptions.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs font-semibold text-ink-soft block mb-1.5" htmlFor="rem-notes">Notes (optional)</label>
        <textarea
          id="rem-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-line text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-sage-200 focus:border-sage-300 resize-none"
        />
      </div>
      <Button type="submit" className="w-full" disabled={!valid}>
        <Plus size={15} />
        Create reminder
      </Button>
    </form>
  );
}

export function RemindersPage() {
  const { reminders, documents, toggleReminder, removeReminder, addReminders, loading } = useStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'overdue' | 'completed'>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const docName = (id: string | null) => documents.find((d) => d.id === id)?.name;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reminders
      .filter((r) => {
        if (filter === 'overdue' && (r.status === 'completed' || daysUntil(r.due_date) >= 0)) return false;
        if (filter === 'completed' && r.status !== 'completed') return false;
        if (q && !r.title.toLowerCase().includes(q) && !(r.notes ?? '').toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if ((a.status === 'completed') !== (b.status === 'completed')) return a.status === 'completed' ? 1 : -1;
        return a.due_date.localeCompare(b.due_date);
      });
  }, [reminders, query, filter]);

  const overdueCount = reminders.filter((r) => r.status === 'upcoming' && daysUntil(r.due_date) < 0).length;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-ink">Smart Reminders</h1>
          <p className="text-ink-soft mt-1 text-sm">
            {overdueCount > 0 ? `${overdueCount} overdue · ` : ''}
            {reminders.filter((r) => r.status === 'upcoming').length} upcoming
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={15} />
          New reminder
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Search reminders…" />
        <div className="flex items-center gap-1.5">
          {(['all', 'overdue', 'completed'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer border ${
                filter === f
                  ? 'bg-sage-500 text-white border-sage-500'
                  : 'bg-card text-ink-soft border-line hover:bg-mist'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton h-16 rounded-xl" />
          ))}
        </div>
      ) : filtered.length ? (
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {filtered.map((r) => (
              <ReminderRow
                key={r.id}
                reminder={r}
                docName={docName(r.document_id)}
                onToggle={() => void toggleReminder(r.id)}
                onDelete={() => void removeReminder(r.id)}
              />
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<BellRing size={22} />}
            title={query || filter !== 'all' ? 'No reminders match' : 'No reminders yet'}
            description={
              query || filter !== 'all'
                ? 'Try a different search or filter.'
                : 'Upload and analyze a document, or create a reminder manually to get started.'
            }
            action={!query && filter === 'all' ? <Button onClick={() => setModalOpen(true)}>Create your first reminder</Button> : undefined}
          />
        </Card>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New reminder">
        <NewReminderForm
          documentOptions={documents.map((d) => ({ id: d.id, name: d.name }))}
          onSubmit={(data) => {
            void addReminders([data]);
            setModalOpen(false);
          }}
        />
      </Modal>
    </div>
  );
}
