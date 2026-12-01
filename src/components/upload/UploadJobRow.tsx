import { motion } from 'motion/react';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { formatBytes } from '@/lib/types';

export type UploadStage =
  | 'validating'
  | 'extracting'
  | 'ocr'
  | 'analyzing'
  | 'saving'
  | 'done'
  | 'error';

export interface UploadJob {
  id: string;
  file: File;
  progress: number;
  stage: UploadStage;
  message: string;
  error?: string;
}

export function UploadJobRow({ job }: { job: UploadJob }) {
  const done = job.stage === 'done';
  const failed = job.stage === 'error';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="flex items-center gap-3.5 rounded-xl border border-line bg-card px-4 py-3"
    >
      <div className="w-9 h-9 rounded-lg bg-mist border border-line flex items-center justify-center shrink-0">
        {done ? (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
            <CheckCircle2 size={17} className="text-ok" />
          </motion.span>
        ) : failed ? (
          <AlertCircle size={17} className="text-err" />
        ) : (
          <Loader2 size={17} className="text-sage-600 animate-spin" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-ink truncate">{job.file.name}</p>
          <span className="text-[11px] text-ink-faint shrink-0">{formatBytes(job.file.size)}</span>
        </div>
        <p className={`text-xs mt-0.5 ${failed ? 'text-err' : 'text-ink-soft'}`}>
          {failed ? job.error : job.message}
        </p>
        {!done && !failed && (
          <div className="mt-2 h-1.5 rounded-full bg-mist overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-sage-400"
              animate={{ width: `${job.progress}%` }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            />
          </div>
        )}
      </div>
    </motion.div>
  );
}
