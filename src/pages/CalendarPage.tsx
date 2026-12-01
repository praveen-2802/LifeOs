import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarDays, Plus } from 'lucide-react';
import { useStore } from '@/hooks/useStore';
import { CalendarMonth } from '@/components/calendar/CalendarMonth';
import { Card, EmptyState, PriorityBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ReminderRow } from '@/components/reminders/ReminderRow';
import { daysUntil, dueLabel, todayIso, type Priority } from '@/lib/types';

export function CalendarPage() {
  const { reminders, documents, addReminders, toggleReminder, removeReminder, loading } = useStore();
  const [selected, setSelected] = useState<string | null>(todayIso());
  const [modalOpen, setModalOpen] = useState(false);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<Priority>('medium');

  const dayReminders = useMemo(
    () => reminders.filter((r) => r.due_date === selected),
    [reminders, selected],
  );

  const docName = (id: string | null) => documents.find((d) => d.id === id)?.name;

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-ink">Calendar</h1>
          <p className="text-ink-soft mt-1 text-sm">See all your deadlines at a glance. Dots mark days with reminders.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={15} />
          Add on {selected ? selected.slice(8, 10) + '/' + selected.slice(5, 7) : 'day'}
        </Button>
      </div>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6 items-start">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <Card className="p-5">
            {loading ? (
              <div className="skeleton h-80 rounded-xl" />
            ) : (
              <CalendarMonth reminders={reminders} selected={selected} onSelectDay={setSelected} />
            )}
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.08 }}>
          <Card className="p-5">
            <h3 className="font-heading font-bold text-ink mb-1">
              {selected ? dueLabel(selected).replace('Due ', '') : 'Select a day'}
            </h3>
            <p className="text-xs text-ink-soft mb-4">
              {dayReminders.length} reminder{dayReminders.length === 1 ? '' : 's'} on this day
            </p>
            <AnimatePresence initial={false}>
              {dayReminders.length ? (
                <div className="space-y-2">
                  {dayReminders.map((r) => (
                    <ReminderRow
                      key={r.id}
                      reminder={r}
                      docName={docName(r.document_id)}
                      onToggle={() => void toggleReminder(r.id)}
                      onDelete={() => void removeReminder(r.id)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<CalendarDays size={22} />}
                  title="Nothing scheduled"
                  description="This day is clear. Pick another day or add a reminder."
                  action={<Button size="sm" onClick={() => setModalOpen(true)}>Add reminder</Button>}
                />
              )}
            </AnimatePresence>
          </Card>
        </motion.div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`New reminder${selected ? ` for ${dueLabel(selected)}` : ''}`}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!quickTitle.trim() || !selected) return;
            void addReminders([
              {
                document_id: null,
                title: quickTitle.trim(),
                notes: null,
                due_date: selected,
                priority: quickPriority,
              },
            ]);
            setQuickTitle('');
            setModalOpen(false);
          }}
        >
          <div>
            <label className="text-xs font-semibold text-ink-soft block mb-1.5" htmlFor="cal-title">What should we remind you about?</label>
            <input
              id="cal-title"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="e.g. Renew insurance policy"
              className="w-full h-10 px-3.5 rounded-xl bg-ivory border border-line text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-sage-200 focus:border-sage-300"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-ink-soft block mb-1.5" htmlFor="cal-prio">Priority</label>
            <select
              id="cal-prio"
              value={quickPriority}
              onChange={(e) => setQuickPriority(e.target.value as Priority)}
              className="w-full h-10 px-3 rounded-xl bg-ivory border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-sage-200 cursor-pointer"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <Button type="submit" className="w-full" disabled={!quickTitle.trim()}>
            <Plus size={15} />
            Create reminder
          </Button>
        </form>
      </Modal>

      {/* Legend + upcoming strip */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-soft">
          <span className="font-semibold text-ink">Legend:</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-err" /> High / overdue</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-champagne-400" /> Medium</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-sage-500" /> Low</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-line" /> Completed</span>
        </div>
      </Card>

      {reminders.filter((r) => r.status === 'upcoming' && daysUntil(r.due_date) >= 0).length > 0 && (
        <div>
          <h2 className="font-heading font-bold text-ink mb-3">Next up</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {reminders
              .filter((r) => r.status === 'upcoming' && daysUntil(r.due_date) >= 0)
              .sort((a, b) => a.due_date.localeCompare(b.due_date))
              .slice(0, 3)
              .map((r, i) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  whileHover={{ y: -3 }}
                >
                  <Card hoverable className="p-4">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <PriorityBadge priority={r.priority} />
                      <span className="text-xs text-ink-soft">{dueLabel(r.due_date)}</span>
                    </div>
                    <p className="text-sm font-semibold text-ink line-clamp-2">{r.title}</p>
                    {docName(r.document_id) && (
                      <p className="text-xs text-sage-600 mt-1.5 truncate">{docName(r.document_id)}</p>
                    )}
                  </Card>
                </motion.div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
