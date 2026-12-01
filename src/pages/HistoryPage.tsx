import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Eye, History as HistoryIcon, Search } from 'lucide-react';
import { useStore } from '@/hooks/useStore';
import { Card, EmptyState } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { DocumentPreviewModal } from '@/components/documents/DocumentPreview';
import { SearchInput } from '@/components/layout/Chrome';
import { formatDate, prettyFileType } from '@/lib/types';

interface TimelineEntry {
  id: string;
  kind: 'document' | 'completed';
  at: string;
  title: string;
  detail: string;
  docId?: string;
}

export function HistoryPage() {
  const { documents, reminders, loading } = useStore();
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState<string | null>(null);

  const entries = useMemo<TimelineEntry[]>(() => {
    const list: TimelineEntry[] = [];
    for (const d of documents) {
      list.push({
        id: `doc-${d.id}`,
        kind: 'document',
        at: d.created_at,
        title: `Analyzed "${d.name}"`,
        detail: `${prettyFileType(d)} · ${d.analysis?.documentType ?? 'Analysis pending'}`,
        docId: d.id,
      });
    }
    for (const r of reminders) {
      if (r.status === 'completed' && r.completed_at) {
        list.push({
          id: `rem-${r.id}`,
          kind: 'completed',
          at: r.completed_at,
          title: `Completed "${r.title}"`,
          detail: `Was due ${formatDate(r.due_date)}`,
        });
      }
    }
    return list.sort((a, b) => b.at.localeCompare(a.at));
  }, [documents, reminders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) => e.title.toLowerCase().includes(q) || e.detail.toLowerCase().includes(q));
  }, [entries, query]);

  const previewDoc = documents.find((d) => d.id === preview) ?? null;

  const groupLabel = (iso: string) => {
    const d = new Date(iso);
    const today = new Date();
    const diffDays = Math.floor((today.getTime() - d.getTime()) / 86400000);
    if (diffDays <= 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return 'This week';
    if (diffDays < 30) return 'This month';
    return 'Earlier';
  };

  const groups: Array<{ label: string; items: TimelineEntry[] }> = [];
  for (const e of filtered) {
    const label = groupLabel(e.at);
    const g = groups.find((x) => x.label === label);
    if (g) g.items.push(e);
    else groups.push({ label, items: [e] });
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-ink">History</h1>
          <p className="text-ink-soft mt-1 text-sm">Everything you have analyzed and completed, newest first.</p>
        </div>
        <SearchInput value={query} onChange={setQuery} placeholder="Search history…" />
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton h-16 rounded-xl" />
          ))}
        </div>
      ) : filtered.length ? (
        <div className="space-y-6">
          {groups.map((g) => (
            <div key={g.label}>
              <p className="text-xs font-bold uppercase tracking-wide text-ink-faint mb-2">{g.label}</p>
              <Card className="p-2">
                <ul className="divide-y divide-line">
                  {g.items.map((e, i) => (
                    <motion.li
                      key={e.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: Math.min(i * 0.03, 0.25) }}
                      className="flex items-center gap-3.5 px-3.5 py-3"
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                          e.kind === 'completed'
                            ? 'bg-sage-100 border-sage-200 text-ok'
                            : 'bg-champagne-100 border-champagne-200 text-champagne-500'
                        }`}
                      >
                        {e.kind === 'completed' ? <CheckCircle2 size={15} /> : <HistoryIcon size={15} />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink truncate">{e.title}</p>
                        <p className="text-xs text-ink-soft">
                          {e.detail} · {new Date(e.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                        </p>
                      </div>
                      {e.docId && (
                        <Button size="sm" variant="ghost" onClick={() => setPreview(e.docId!)}>
                          <Eye size={14} />
                          View
                        </Button>
                      )}
                    </motion.li>
                  ))}
                </ul>
              </Card>
            </div>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<Search size={22} />}
            title="No history yet"
            description="Once you upload documents or complete reminders, your activity will appear here."
          />
        </Card>
      )}

      <Modal open={!!previewDoc} onClose={() => setPreview(null)} title={previewDoc?.name ?? ''} wide>
        {previewDoc && <DocumentPreviewModal doc={previewDoc} />}
      </Modal>
    </div>
  );
}
