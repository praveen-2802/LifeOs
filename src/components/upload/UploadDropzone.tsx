import { useCallback, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileUp, FolderOpen, FileType2, ImageIcon, FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatBytes } from '@/lib/types';

export const ACCEPTED = '.pdf,.png,.jpg,.jpeg,.docx,.txt';
export const ACCEPTED_EXTS = ['pdf', 'png', 'jpg', 'jpeg', 'docx', 'txt'];

export function validateFiles(files: FileList | File[]): { accepted: File[]; rejected: string[] } {
  const accepted: File[] = [];
  const rejected: string[] = [];
  for (const f of Array.from(files)) {
    const ext = f.name.toLowerCase().split('.').pop() ?? '';
    if (ACCEPTED_EXTS.includes(ext) && f.size <= 25 * 1024 * 1024) accepted.push(f);
    else rejected.push(f.name);
  }
  return { accepted, rejected };
}

export function UploadDropzone({
  onFiles,
  compact = false,
  note,
}: {
  onFiles: (files: File[]) => void;
  compact?: boolean;
  note?: string | null;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const { accepted } = validateFiles(e.dataTransfer.files);
      if (accepted.length) onFiles(accepted);
    },
    [onFiles],
  );

  return (
    <motion.div
      animate={{
        scale: dragging ? 1.01 : 1,
        borderColor: dragging ? '#8A9B83' : '#E9E6DF',
        backgroundColor: dragging ? '#F4F6F2' : '#FFFFFF',
      }}
      transition={{ duration: 0.2 }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={`relative border-2 border-dashed rounded-2xl cursor-pointer flex flex-col items-center justify-center text-center transition-shadow ${
        dragging ? 'shadow-lifted' : 'hover:shadow-soft'
      } ${compact ? 'p-6' : 'p-10 md:p-14'}`}
      role="button"
      aria-label="Upload documents"
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED}
        className="hidden"
        onChange={(e) => {
          const { accepted } = validateFiles(e.target.files ?? []);
          if (accepted.length) onFiles(accepted);
          e.target.value = '';
        }}
      />

      <motion.div
        animate={dragging ? { y: -6, scale: 1.06 } : { y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        className="w-14 h-14 rounded-2xl bg-sage-100 border border-sage-200 flex items-center justify-center text-sage-600 mb-4"
      >
        <FileUp size={24} />
      </motion.div>

      <p className="font-heading font-bold text-ink text-base">
        {dragging ? 'Drop your files to begin' : 'Drag & drop your documents here'}
      </p>
      <p className="text-sm text-ink-soft mt-1.5 max-w-sm">
        Or click to browse. We read PDFs, Word files, images and text files, then explain
        everything in plain language.
      </p>

      <div
        onClick={(e) => e.stopPropagation()}
        className="mt-5"
      >
        <Button
          variant="primary"
          size={compact ? 'md' : 'lg'}
          onClick={() => inputRef.current?.click()}
        >
          <FolderOpen size={16} />
          Browse files
        </Button>
      </div>

      <div className="flex items-center gap-2 mt-5 text-[11px] text-ink-faint">
        <FileType2 size={13} />
        <span>PDF</span>
        <span>·</span>
        <ImageIcon size={13} />
        <span>PNG / JPG</span>
        <span>·</span>
        <FileText size={13} />
        <span>DOCX / TXT</span>
        <span>·</span>
        <span>Max 25 MB</span>
      </div>

      <AnimatePresence>
        {note && (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 text-xs text-warn bg-amber-50 border border-champagne-200 rounded-lg px-3 py-2"
          >
            {note}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
