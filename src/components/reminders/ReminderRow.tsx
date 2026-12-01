import { motion } from 'motion/react';
import { Check, Clock } from 'lucide-react';
import type { Reminder } from '@/lib/types';
import { daysUntil, dueLabel, formatDate } from '@/lib/types';
import { PriorityBadge } from '@/components/ui/Card';

export function ReminderRow({
  reminder,
  docName,
  onToggle,
  onDelete,
  onOpenDoc,
}: {
  reminder: Reminder;
  docName?: string;
  onToggle: () => void;
  onDelete: () => void;
  onOpenDoc?: () => void;
}) {
  const overdue = reminder.status === 'upcoming' && daysUntil(reminder.due_date) < 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -24, transition: { duration: 0.2 } }}
      whileHover={{ y: -2 }}
      className={`flex items-center gap-3.5 rounded-xl border px-4 py-3.5 transition-colors ${
        reminder.status === 'completed'
          ? 'bg-mist/60 border-line'
          : overdue
            ? 'bg-red-50/60 border-red-200/70'
            : 'bg-card border-line hover:shadow-soft'
      }`}
    >
      <motion.button
        whileTap={{ scale: 0.85 }}
        onClick={onToggle}
        aria-label={reminder.status === 'completed' ? 'Mark as not done' : 'Mark as done'}
        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
          reminder.status === 'completed'
            ? 'bg-ok border-ok text-white'
            : 'border-line hover:border-sage-500'
        }`}
      >
        {reminder.status === 'completed' && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }}>
            <Check size={13} strokeWidth={3} />
          </motion.span>
        )}
      </motion.button>

      <div className="min-w-0 flex-1">
        <p
          className={`text-sm font-semibold truncate ${
            reminder.status === 'completed' ? 'text-ink-faint line-through' : 'text-ink'
          }`}
        >
          {reminder.title}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
          <span className={`text-xs ${overdue ? 'text-err font-semibold' : 'text-ink-soft'}`}>
            {reminder.status === 'completed' ? `Was due ${formatDate(reminder.due_date)}` : dueLabel(reminder.due_date)}
          </span>
          {docName && (
            <button
              onClick={onOpenDoc}
              className="text-xs text-sage-600 hover:text-sage-700 hover:underline cursor-pointer truncate max-w-[180px]"
            >
              {docName}
            </button>
          )}
        </div>
        {reminder.notes && reminder.status !== 'completed' && (
          <p className="text-xs text-ink-faint mt-1 line-clamp-1">{reminder.notes}</p>
        )}
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {overdue && reminder.status !== 'completed' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 text-err px-2.5 py-0.5 text-[11px] font-semibold">
            <Clock size={11} />
            Overdue
          </span>
        )}
        {reminder.status !== 'completed' && <PriorityBadge priority={reminder.priority} />}
        <button
          onClick={onDelete}
          className="text-xs text-ink-faint hover:text-err transition-colors cursor-pointer font-medium"
          aria-label="Delete reminder"
        >
          Delete
        </button>
      </div>
    </motion.div>
  );
}
