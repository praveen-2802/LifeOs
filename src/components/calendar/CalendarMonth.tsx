import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { toIsoDate, todayIso } from '@/lib/types';
import type { Reminder } from '@/lib/types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function monthMatrix(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  const cells: Date[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    cells.push(d);
  }
  return cells;
}

export function CalendarMonth({
  reminders,
  onSelectDay,
  selected,
}: {
  reminders: Reminder[];
  onSelectDay?: (iso: string) => void;
  selected?: string | null;
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [direction, setDirection] = useState(0);

  const byDate = new Map<string, Reminder[]>();
  for (const r of reminders) {
    const list = byDate.get(r.due_date) ?? [];
    list.push(r);
    byDate.set(r.due_date, list);
  }

  const shift = (delta: number) => {
    setDirection(delta);
    const m = month + delta;
    if (m < 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else if (m > 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth(m);
    }
  };

  const cells = monthMatrix(year, month);
  const today = todayIso();

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading font-bold text-ink">
          {MONTH_NAMES[month]} <span className="text-ink-soft font-semibold">{year}</span>
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => shift(-1)}
            className="p-2 rounded-lg border border-line bg-card text-ink-soft hover:text-ink hover:bg-mist transition-colors cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => {
              setYear(now.getFullYear());
              setMonth(now.getMonth());
              setDirection(0);
            }}
            className="px-3 py-2 rounded-lg border border-line bg-card text-xs font-semibold text-ink-soft hover:text-ink hover:bg-mist transition-colors cursor-pointer"
          >
            Today
          </button>
          <button
            onClick={() => shift(1)}
            className="p-2 rounded-lg border border-line bg-card text-ink-soft hover:text-ink hover:bg-mist transition-colors cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((d) => (
          <div key={d} className="text-[11px] font-semibold text-ink-faint text-center py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="relative">
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={`${year}-${month}`}
            initial={{ opacity: 0, x: direction > 0 ? 32 : -32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction > 0 ? -32 : 32 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="grid grid-cols-7 gap-1"
          >
            {cells.map((d) => {
              const iso = toIsoDate(d);
              const inMonth = d.getMonth() === month;
              const isToday = iso === today;
              const dayRems = byDate.get(iso) ?? [];
              const isSelected = selected === iso;
              return (
                <button
                  key={iso}
                  onClick={() => onSelectDay?.(iso)}
                  className={`relative aspect-square rounded-xl border p-1.5 flex flex-col items-start transition-colors cursor-pointer text-left ${
                    isSelected
                      ? 'border-sage-500 bg-sage-100'
                      : inMonth
                        ? 'border-line bg-card hover:bg-mist'
                        : 'border-transparent bg-transparent opacity-40 hover:bg-mist'
                  } ${isToday && !isSelected ? 'border-champagne-300' : ''}`}
                >
                  <span
                    className={`text-xs font-semibold ${
                      isToday
                        ? 'text-champagne-500'
                        : inMonth
                          ? 'text-ink'
                          : 'text-ink-faint'
                    }`}
                  >
                    {d.getDate()}
                  </span>
                  {isToday && isSelected && (
                    <motion.span
                      layoutId="today-dot"
                      className="absolute inset-0 rounded-xl ring-2 ring-champagne-300 pointer-events-none"
                    />
                  )}
                  <div className="mt-auto flex gap-0.5 flex-wrap">
                    {dayRems.slice(0, 3).map((r) => (
                      <span
                        key={r.id}
                        className={`w-1.5 h-1.5 rounded-full ${
                          r.status === 'completed'
                            ? 'bg-line'
                            : r.priority === 'high'
                              ? 'bg-err'
                              : r.priority === 'medium'
                                ? 'bg-champagne-400'
                                : 'bg-sage-500'
                        }`}
                      />
                    ))}
                    {dayRems.length > 3 && (
                      <span className="text-[8px] font-bold text-ink-faint">+{dayRems.length - 3}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
