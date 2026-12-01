import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles, Eye, FileSearch, BellPlus, ScanText, PenLine } from 'lucide-react';
import { useStore } from '@/hooks/useStore';
import { useProcessing } from '@/hooks/useProcessing';
import { UploadDropzone } from '@/components/upload/UploadDropzone';
import { UploadJobRow } from '@/components/upload/UploadJobRow';
import { AnalysisResult } from '@/components/upload/AnalysisResult';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { DocumentPreviewModal } from '@/components/documents/DocumentPreview';
import { ReminderRow } from '@/components/reminders/ReminderRow';
import { formatBytes, prettyFileType, shiftDate, type Analysis, type DocumentItem } from '@/lib/types';

type Stage = 'pick' | 'scanning' | 'result';

const DOC_TYPES = [
  'PAN Card', 'Aadhaar Card', 'Passport', 'Driving Licence', 'Voter ID',
  'Bank Statement', 'Invoice', 'Receipt', 'Bill',
  'College Notice', 'Examination Notice', 'Certificate',
  'Contract', 'Agreement', 'Insurance Policy', 'Medical Report',
  'Appointment Letter', 'Government Notice', 'Business Document', 'Other Document',
];

const LEAD_OPTIONS = [
  { days: 7, label: '7 days before' },
  { days: 3, label: '3 days before' },
  { days: 1, label: '1 day before' },
  { days: 0, label: 'On the due date' },
] as const;

function SuggestedReminderRow({
  suggestion,
  docId,
  onAdd,
  added,
}: {
  suggestion: Analysis['suggestedReminders'][number];
  docId: string;
  onAdd: (title: string, dueDate: string, notes: string | null, priority: 'low' | 'medium' | 'high') => void;
  added: boolean;
}) {
  const eventDate = suggestion.eventDate ?? suggestion.dueDate;
  const [lead, setLead] = useState<number>(0);
  const dueDate = lead > 0 ? shiftDate(eventDate, -lead) : eventDate;
  const key = `${suggestion.title}|${dueDate}`;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-mist/50 px-4 py-3"
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{suggestion.title}</p>
        <p className="text-xs text-ink-soft mt-0.5">
          Event on {eventDate}
          {suggestion.kind ? ` · ${suggestion.kind}` : ''}
        </p>
      </div>
      <select
        value={lead}
        onChange={(e) => setLead(Number(e.target.value))}
        className="h-9 px-2.5 rounded-lg bg-card border border-line text-xs font-medium text-ink focus:outline-none focus:ring-2 focus:ring-sage-200 cursor-pointer"
        aria-label="Remind me"
      >
        {LEAD_OPTIONS.map((o) => (
          <option key={o.days} value={o.days}>{o.label}</option>
        ))}
      </select>
      <Button
        size="sm"
        variant={added ? 'secondary' : 'primary'}
        onClick={() => !added && onAdd(suggestion.title, dueDate, suggestion.notes ?? null, suggestion.priority)}
        disabled={added}
      >
        {added ? 'Added' : `Add (${dueDate})`}
      </Button>
      <span className="hidden">{docId}{key}</span>
    </motion.li>
  );
}

export function UploadPage() {
  const { documents, reminders, addDocument, addReminders, toggleReminder, removeReminder } = useStore();
  const { jobs, processFiles, engine, providerName } = useProcessing({
    onDone: (doc) => {
      addDocument(doc);
      setLatest(doc);
      setStage('result');
    },
  });

  const [stage, setStage] = useState<Stage>('pick');
  const [latest, setLatest] = useState<DocumentItem | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [addedKeys, setAddedKeys] = useState<Set<string>>(new Set());
  const [correctOpen, setCorrectOpen] = useState(false);
  const [correctedType, setCorrectedType] = useState('');

  const analysis: Analysis | null = latest?.analysis ?? null;
  const latestReminders = latest ? reminders.filter((r) => r.document_id === latest.id) : [];

  const handleFiles = (files: File[]) => {
    setStage('scanning');
    void processFiles(files);
  };

  const addSuggestion = (
    title: string,
    dueDate: string,
    notes: string | null,
    priority: 'low' | 'medium' | 'high',
  ) => {
    if (!latest) return;
    void addReminders([
      {
        document_id: latest.id,
        title,
        notes,
        due_date: dueDate,
        priority,
      },
    ]);
    setAddedKeys((prev) => new Set(prev).add(`${title}|${dueDate}`));
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <AnimatePresence mode="wait">
        {stage === 'pick' && (
          <motion.div
            key="pick"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div>
              <h1 className="font-heading text-2xl font-extrabold text-ink">Upload & Analyze</h1>
              <p className="text-ink-soft mt-1 text-sm">
                Upload a document and LifeOS will identify it, explain it simply, and suggest reminders.
              </p>
            </div>

            <UploadDropzone onFiles={handleFiles} />

            {documents.length > 0 && (
              <Card className="p-5">
                <h3 className="font-heading font-bold text-ink text-sm mb-3">Or re-open a recent document</h3>
                <ul className="space-y-1.5">
                  {documents.slice(0, 4).map((d) => (
                    <li key={d.id}>
                      <button
                        onClick={() => {
                          setLatest(d);
                          setAddedKeys(new Set());
                          setStage('result');
                        }}
                        className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-line hover:bg-mist transition-colors text-left cursor-pointer"
                      >
                        <span className="text-sm font-medium text-ink truncate">{d.name}</span>
                        <span className="text-xs text-ink-faint shrink-0">
                          {d.analysis?.documentType ?? 'Unknown type'} · {prettyFileType(d)} · {formatBytes(d.file_size)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </motion.div>
        )}

        {stage === 'scanning' && (
          <motion.div
            key="scanning"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div>
              <h1 className="font-heading text-2xl font-extrabold text-ink flex items-center gap-2.5">
                <ScanText size={24} className="text-sage-600" />
                Identifying your document
              </h1>
              <p className="text-ink-soft mt-1 text-sm">
                LifeOS is reading, identifying and extracting the details that matter.
              </p>
            </div>

            <Card className="p-8">
              <div className="flex flex-col items-center">
                <div className="relative w-24 h-28 rounded-xl border border-line bg-mist overflow-hidden mb-6">
                  <div className="absolute inset-x-0 top-3 space-y-2 px-3">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="h-1.5 rounded-full bg-line" style={{ width: `${90 - i * 12}%` }} />
                    ))}
                  </div>
                  <motion.div
                    className="absolute inset-x-0 h-10 bg-gradient-to-b from-sage-300/70 to-transparent"
                    animate={{ top: ['-20%', '80%', '-20%'] }}
                    transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
                  />
                </div>
                <p className="text-sm font-semibold text-ink">Document intelligence in progress…</p>
                <div className="w-56 h-1.5 rounded-full bg-mist overflow-hidden mt-3">
                  <motion.div
                    className="h-full bg-sage-400 rounded-full"
                    animate={{ width: ['10%', '90%'] }}
                    transition={{ duration: 2.2, ease: 'easeInOut' }}
                  />
                </div>
              </div>
            </Card>

            <div className="space-y-2">
              {jobs.map((job) => (
                <UploadJobRow key={job.id} job={job} />
              ))}
            </div>
          </motion.div>
        )}

        {stage === 'result' && latest && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-heading text-2xl font-extrabold text-ink flex items-center gap-2.5">
                  <Sparkles size={22} className="text-sage-600" />
                  Analysis ready
                </h1>
                <p className="text-ink-soft mt-1 text-sm">{latest.name}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={() => setShowPreview(true)}>
                  <Eye size={15} />
                  Preview file
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setStage('pick');
                    setLatest(null);
                  }}
                >
                  Analyze another
                </Button>
              </div>
            </div>

            {analysis && <AnalysisResult analysis={analysis} fileName={latest.name} />}

            {analysis && (
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-heading font-bold text-ink flex items-center gap-2 text-sm">
                      <PenLine size={15} className="text-sage-600" />
                      Not the right document type?
                    </h3>
                    <p className="text-xs text-ink-soft mt-1">
                      Currently identified as <span className="font-semibold">{analysis.documentType}</span>.
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setCorrectedType(analysis.documentType);
                      setCorrectOpen(true);
                    }}
                  >
                    Correct type
                  </Button>
                </div>
              </Card>
            )}

            {analysis && analysis.suggestedReminders.length > 0 && (
              <Card className="p-5">
                <h3 className="font-heading font-bold text-ink mb-1 flex items-center gap-2">
                  <BellPlus size={16} className="text-sage-600" />
                  Suggested reminders
                </h3>
                <p className="text-sm text-ink-soft mb-4">
                  Review each suggestion, pick when you want to be reminded, then approve it. Nothing is
                  added without your confirmation.
                </p>
                <ul className="space-y-2">
                  {analysis.suggestedReminders.map((s, i) => {
                    const eventDate = s.eventDate ?? s.dueDate;
                    const added = Array.from(addedKeys).some((k) => k.startsWith(`${s.title}|`));
                    return (
                      <SuggestedReminderRow
                        key={`${s.title}-${i}`}
                        suggestion={s}
                        docId={latest.id}
                        added={added}
                        onAdd={addSuggestion}
                      />
                    );
                  })}
                </ul>
              </Card>
            )}

            {analysis && analysis.suggestedReminders.length === 0 && (
              <Card className="p-5">
                <h3 className="font-heading font-bold text-ink mb-1 flex items-center gap-2">
                  <BellPlus size={16} className="text-sage-600" />
                  Suggested reminders
                </h3>
                <p className="text-sm text-ink-soft">
                  No actionable dates were found in this document, so no reminders are suggested.
                </p>
              </Card>
            )}

            {latestReminders.length > 0 && (
              <Card className="p-5">
                <h3 className="font-heading font-bold text-ink mb-4">Reminders from this document</h3>
                <div className="space-y-2">
                  {latestReminders.map((r) => (
                    <ReminderRow
                      key={r.id}
                      reminder={r}
                      onToggle={() => void toggleReminder(r.id)}
                      onDelete={() => void removeReminder(r.id)}
                    />
                  ))}
                </div>
              </Card>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {stage === 'pick' && jobs.length > 0 && (
        <div className="space-y-2">
          {jobs.map((job) => (
            <UploadJobRow key={job.id} job={job} />
          ))}
        </div>
      )}

      {stage === 'pick' && !documents.length && !jobs.length && (
        <EmptyState
          icon={<FileSearch size={22} />}
          title="Nothing analyzed yet"
          description="Upload a PAN card, passport, invoice, notice or any other document — LifeOS will identify it and surface what matters."
        />
      )}

      <Modal open={showPreview} onClose={() => setShowPreview(false)} title="Document preview" wide>
        {latest && <DocumentPreviewModal doc={latest} />}
      </Modal>

      <Modal open={correctOpen} onClose={() => setCorrectOpen(false)} title="Correct document type">
        <div className="space-y-4">
          <p className="text-sm text-ink-soft">
            If we identified this document incorrectly, choose the right type. Your correction is
            saved with the document.
          </p>
          <select
            value={correctedType}
            onChange={(e) => setCorrectedType(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-ivory border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-sage-200 cursor-pointer"
            aria-label="Corrected document type"
          >
            {DOC_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <Button
            className="w-full"
            onClick={() => {
              if (latest && analysis) {
                const updated: DocumentItem = {
                  ...latest,
                  analysis: { ...analysis, documentType: correctedType },
                };
                setLatest(updated);
              }
              setCorrectOpen(false);
            }}
          >
            Save correction
          </Button>
        </div>
      </Modal>
    </div>
  );
}
