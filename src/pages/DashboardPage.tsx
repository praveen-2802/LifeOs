import { motion } from 'motion/react';
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CheckCircle2,
  FileText,
  Files,
  Clock,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useStore } from '@/hooks/useStore';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { Card, EmptyState, PriorityBadge, SectionHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { UploadDropzone } from '@/components/upload/UploadDropzone';
import { useProcessing } from '@/hooks/useProcessing';
import { UploadJobRow } from '@/components/upload/UploadJobRow';
import type { PageId } from '@/components/layout/Chrome';
import {
  daysUntil,
  dueLabel,
  prettyFileType,
  relativeTime,
  type DocumentItem,
  type Reminder,
} from '@/lib/types';

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
  delay,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  tone: 'sage' | 'champagne' | 'danger' | 'neutral';
  delay: number;
  onClick?: () => void;
}) {
  const tones = {
    sage: 'bg-sage-100 text-sage-700 border-sage-200',
    champagne: 'bg-champagne-100 text-champagne-500 border-champagne-200',
    danger: 'bg-red-50 text-err border-red-200',
    neutral: 'bg-mist text-ink-soft border-line',
  } as const;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
    >
      <Card hoverable className="p-5 cursor-pointer" >
        <button onClick={onClick} className="w-full text-left cursor-pointer">
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-3 ${tones[tone]}`}>
            <Icon size={18} />
          </div>
          <p className="font-heading text-3xl font-extrabold text-ink">
            <AnimatedNumber value={value} />
          </p>
          <p className="text-sm text-ink-soft mt-0.5">{label}</p>
        </button>
      </Card>
    </motion.div>
  );
}

export function DashboardPage({
  onNavigate,
  onViewDocument,
}: {
  onNavigate: (p: PageId) => void;
  onViewDocument: (doc: DocumentItem) => void;
}) {
  const { documents, reminders, addDocument, loading, error } = useStore();
  const { jobs, processFiles } = useProcessing({ onDone: addDocument });

  const upcoming = reminders
    .filter((r) => r.status === 'upcoming')
    .sort((a, b) => a.due_date.localeCompare(b.due_date));
  const overdue = upcoming.filter((r) => daysUntil(r.due_date) < 0);
  const completed = reminders.filter((r) => r.status === 'completed');

  const docName = (id: string | null) =>
    documents.find((d) => d.id === id)?.name;

  const nextReminders = upcoming.slice(0, 5);
  const recentDocs = documents.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="font-heading text-2xl md:text-[32px] font-extrabold text-ink tracking-tight">
          Your life, organized intelligently.
        </h1>
        <p className="text-ink-soft mt-1.5 max-w-xl">
          Turn complex documents into clear insights, important tasks and timely reminders.
        </p>
      </motion.section>

      {error && (
        <div className="rounded-xl border border-champagne-200 bg-amber-50 text-warn text-sm px-4 py-3">
          {error}
        </div>
      )}

      {/* Quick upload */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
      >
        <UploadDropzone onFiles={processFiles} />
        {jobs.length > 0 && (
          <div className="mt-4 space-y-2">
            {jobs.map((job) => (
              <UploadJobRow key={job.id} job={job} />
            ))}
          </div>
        )}
      </motion.section>

      {/* Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Files} label="Total documents" value={documents.length} tone="sage" delay={0} onClick={() => onNavigate('documents')} />
        <StatCard icon={BellRing} label="Upcoming reminders" value={upcoming.length} tone="champagne" delay={0.06} onClick={() => onNavigate('reminders')} />
        <StatCard icon={Clock} label="Overdue tasks" value={overdue.length} tone="danger" delay={0.12} onClick={() => onNavigate('reminders')} />
        <StatCard icon={CheckCircle2} label="Completed tasks" value={completed.length} tone="neutral" delay={0.18} onClick={() => onNavigate('history')} />
      </section>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Upcoming reminders */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <SectionHeader
            title="Upcoming reminders"
            subtitle="What needs your attention next"
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigate('reminders')}>
                View all <ArrowRight size={14} />
              </Button>
            }
          />
          <Card className="p-2">
            {loading ? (
              <div className="p-4 space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="skeleton h-14 rounded-xl" />
                ))}
              </div>
            ) : nextReminders.length ? (
              <ul className="divide-y divide-line">
                {nextReminders.map((r, i) => (
                  <motion.li
                    key={r.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-center gap-3 px-3.5 py-3"
                  >
                    <div className={`w-2 h-2 rounded-full shrink-0 ${
                      daysUntil(r.due_date) < 0 ? 'bg-err' : r.priority === 'high' ? 'bg-err' : r.priority === 'medium' ? 'bg-champagne-400' : 'bg-sage-500'
                    }`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink truncate">{r.title}</p>
                      <p className="text-xs text-ink-soft">
                        {dueLabel(r.due_date)}
                        {docName(r.document_id) ? ` · ${docName(r.document_id)}` : ''}
                      </p>
                    </div>
                    <PriorityBadge priority={r.priority} />
                  </motion.li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<BellRing size={22} />}
                title="No reminders yet"
                description="Analyze a document and LifeOS will suggest reminders for the deadlines it finds."
                action={<Button onClick={() => onNavigate('upload')}>Upload a document</Button>}
              />
            )}
          </Card>
        </motion.section>

        {/* Recent documents */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          <SectionHeader
            title="Recent documents"
            subtitle="Your latest uploads and their status"
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigate('documents')}>
                View all <ArrowRight size={14} />
              </Button>
            }
          />
          <Card className="p-2">
            {loading ? (
              <div className="p-4 space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="skeleton h-14 rounded-xl" />
                ))}
              </div>
            ) : recentDocs.length ? (
              <ul className="divide-y divide-line">
                {recentDocs.map((d, i) => (
                  <motion.li
                    key={d.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <button
                      onClick={() => onViewDocument(d)}
                      className="w-full flex items-center gap-3 px-3.5 py-3 text-left hover:bg-mist/70 rounded-xl transition-colors cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-lg bg-sage-100 border border-sage-200 text-sage-700 flex items-center justify-center shrink-0">
                        <FileText size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink truncate">{d.name}</p>
                        <p className="text-xs text-ink-soft">
                          {prettyFileType(d)} · {relativeTime(d.created_at)}
                        </p>
                      </div>
                      {d.analysis ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sage-100 text-ok px-2.5 py-0.5 text-[11px] font-semibold">
                          Ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-mist text-ink-faint px-2.5 py-0.5 text-[11px] font-semibold">
                          No analysis
                        </span>
                      )}
                    </button>
                  </motion.li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<FileText size={22} />}
                title="No documents yet"
                description="Upload your first PDF, image or Word file and it will appear here with a full analysis."
                action={<Button onClick={() => onNavigate('upload')}>Upload a document</Button>}
              />
            )}
          </Card>
        </motion.section>
      </div>

      {/* Quick actions */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <SectionHeader title="Quick actions" />
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { label: 'Upload document', desc: 'Analyze a new file with AI', icon: Files, page: 'upload' as PageId },
            { label: 'View reminders', desc: 'Check deadlines and tasks', icon: BellRing, page: 'reminders' as PageId },
            { label: 'Open calendar', desc: 'See your month at a glance', icon: CalendarDays, page: 'calendar' as PageId },
          ].map((a, i) => {
            const Icon = a.icon;
            return (
              <motion.button
                key={a.page}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22 + i * 0.06 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onNavigate(a.page)}
                className="flex items-center gap-4 bg-card border border-line rounded-2xl p-5 text-left shadow-soft hover:shadow-lifted transition-shadow cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-sage-100 border border-sage-200 text-sage-700 flex items-center justify-center shrink-0">
                  <Icon size={19} />
                </div>
                <div>
                  <p className="font-heading font-bold text-ink text-sm">{a.label}</p>
                  <p className="text-xs text-ink-soft mt-0.5">{a.desc}</p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
}
