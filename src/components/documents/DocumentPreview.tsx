import { motion } from 'motion/react';
import type { AnalysisStatus } from '@/lib/types';
import { prettyFileType, formatBytes, type DocumentItem } from '@/lib/types';
import { FileText, ImageIcon, FileCheck2 } from 'lucide-react';

export function DocTypeIcon({ fileType, size = 16 }: { fileType: string; size?: number }) {
  if (fileType === 'image') return <ImageIcon size={size} />;
  return <FileText size={size} />;
}

export function StatusBadge({ status }: { status: AnalysisStatus }) {
  if (status === 'analyzing')
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-champagne-100 text-champagne-500 px-2.5 py-0.5 text-[11px] font-semibold">
        <motion.span
          className="w-1.5 h-1.5 rounded-full bg-champagne-400"
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ repeat: Infinity, duration: 1.2 }}
        />
        Analyzing
      </span>
    );
  if (status === 'failed')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 text-err px-2.5 py-0.5 text-[11px] font-semibold">
        <AlertCircleIcon /> Failed
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sage-100 text-ok px-2.5 py-0.5 text-[11px] font-semibold">
      <FileCheck2 size={11} /> Ready
    </span>
  );
}

function AlertCircleIcon() {
  return <span className="w-1.5 h-1.5 rounded-full bg-err" />;
}

export function DocumentPreviewModal({ doc }: { doc: DocumentItem }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
        <span className="rounded-full bg-mist border border-line px-2.5 py-1 font-semibold">{prettyFileType(doc)}</span>
        <span>{formatBytes(doc.file_size)}</span>
        {doc.page_count ? <span>· {doc.page_count} page{doc.page_count > 1 ? 's' : ''}</span> : null}
      </div>

      {doc.preview_data ? (
        <motion.img
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          src={doc.preview_data}
          alt={`Preview of ${doc.name}`}
          className="w-full max-h-80 object-contain rounded-xl border border-line bg-mist"
        />
      ) : (
        <div className="rounded-xl border border-line bg-mist p-4 max-h-64 overflow-y-auto">
          {doc.text_content ? (
            <pre className="whitespace-pre-wrap text-xs leading-relaxed text-ink-soft font-body">
              {doc.text_content.slice(0, 4000)}
              {doc.text_content.length > 4000 ? '\n\n… (truncated preview)' : ''}
            </pre>
          ) : (
            <p className="text-sm text-ink-faint">No text preview available for this file.</p>
          )}
        </div>
      )}
    </div>
  );
}
