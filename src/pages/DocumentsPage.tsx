import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Eye, FileText, Trash2, Search, ArrowRight } from 'lucide-react';
import { useStore } from '@/hooks/useStore';
import { Card, EmptyState } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { DocumentPreviewModal } from '@/components/documents/DocumentPreview';
import { SearchInput } from '@/components/layout/Chrome';
import { formatBytes, prettyFileType, relativeTime, type DocumentItem } from '@/lib/types';

export function DocumentsPage({ onAnalyzeNew }: { onAnalyzeNew: () => void }) {
  const { documents, removeDocument, loading } = useStore();
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState<DocumentItem | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.analysis?.documentType.toLowerCase().includes(q) ||
        d.text_content?.toLowerCase().includes(q),
    );
  }, [documents, query]);

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-ink">My Documents</h1>
          <p className="text-ink-soft mt-1 text-sm">
            {documents.length} document{documents.length === 1 ? '' : 's'} · searchable by name, type or content
          </p>
        </div>
        <SearchInput value={query} onChange={setQuery} placeholder="Search documents…" />
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton h-28 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {filtered.map((d, i) => (
            <motion.div
              key={d.id}
              layout
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.3) }}
            >
              <Card hoverable className="p-5 h-full flex flex-col">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-sage-100 border border-sage-200 text-sage-700 flex items-center justify-center shrink-0">
                    <FileText size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink truncate">{d.name}</p>
                    <p className="text-xs text-ink-soft mt-0.5">
                      {prettyFileType(d)} · {formatBytes(d.file_size)} · {relativeTime(d.created_at)}
                    </p>
                    {d.analysis && (
                      <p className="text-xs text-sage-700 font-semibold mt-1.5">
                        {d.analysis.documentType}
                      </p>
                    )}
                  </div>
                </div>
                {d.analysis && (
                  <p className="text-xs text-ink-soft mt-3 line-clamp-2 leading-relaxed">
                    {d.analysis.summary}
                  </p>
                )}
                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-line">
                  <Button size="sm" variant="secondary" onClick={() => setPreview(d)}>
                    <Eye size={14} />
                    Preview
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      if (window.confirm(`Delete "${d.name}"? Its reminders will be kept.`)) {
                        void removeDocument(d.id);
                      }
                    }}
                  >
                    <Trash2 size={14} />
                    Delete
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      ) : documents.length ? (
        <Card>
          <EmptyState
            icon={<Search size={22} />}
            title="No matches"
            description={`No documents match "${query}". Try a different search term.`}
          />
        </Card>
      ) : (
        <Card>
          <EmptyState
            icon={<FileText size={22} />}
            title="No documents yet"
            description="Upload your first document to see its full analysis here."
            action={<Button onClick={onAnalyzeNew}>Upload & Analyze</Button>}
          />
        </Card>
      )}

      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.name ?? ''} wide>
        {preview && <DocumentPreviewModal doc={preview} />}
      </Modal>
    </div>
  );
}
