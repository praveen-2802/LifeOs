import { useCallback, useState } from 'react';
import { extractDocument } from '@/lib/extractDocument';
import { analyzeDocument } from '@/lib/analyze';
import { createProviderChain } from '@/lib/aiProvider';
import { insertDocument } from '@/lib/db';
import type { DocumentItem } from '@/lib/types';
import { supabaseConfigured } from '@/lib/supabase';
import type { UploadJob } from '@/components/upload/UploadJobRow';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const provider = createProviderChain(analyzeDocument);

export function useProcessing({ onDone }: { onDone: (doc: DocumentItem) => void }) {
  const [jobs, setJobs] = useState<UploadJob[]>([]);

  const patchJob = useCallback((id: string, patch: Partial<UploadJob>) => {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  }, []);

  const processFile = useCallback(
    async (file: File) => {
      const id = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setJobs((prev) => [
        ...prev,
        { id, file, progress: 6, stage: 'validating', message: 'Validating file…' },
      ]);

      try {
        await wait(250);
        patchJob(id, { progress: 18, stage: 'extracting', message: 'Extracting text and content…' });
        const extraction = await extractDocument(file);
        await wait(250);

        patchJob(id, { progress: 45, stage: 'ocr', message: 'Reading and identifying document…' });
        await wait(400);

        patchJob(id, { progress: 62, stage: 'analyzing', message: 'Analyzing content and extracting details…' });
        let analysis;
        try {
          analysis = await provider.analyze(extraction.text, file.name);
        } catch {
          // External AI failed or is not configured — fall back to local analysis
          analysis = analyzeDocument(extraction.text, file.name);
        }
        await wait(350);

        patchJob(id, { progress: 86, stage: 'saving', message: 'Saving results…' });

        let doc: DocumentItem;
        if (supabaseConfigured) {
          doc = await insertDocument({
            name: file.name,
            file_type: extraction.kind,
            file_size: file.size,
            text_content: extraction.text.slice(0, 200000),
            preview_data: extraction.previewData,
            analysis,
            page_count: extraction.pages,
          });
        } else {
          doc = {
            id: id,
            name: file.name,
            file_type: extraction.kind,
            file_size: file.size,
            text_content: extraction.text,
            preview_data: extraction.previewData,
            analysis,
            page_count: extraction.pages,
            created_at: new Date().toISOString(),
          };
        }

        await wait(200);
        patchJob(id, { progress: 100, stage: 'done', message: 'Analysis complete' });
        onDone(doc);

        setTimeout(() => {
          setJobs((prev) => prev.filter((j) => j.id !== id));
        }, 3500);
      } catch (e) {
        patchJob(id, {
          stage: 'error',
          message: '',
          error: e instanceof Error ? e.message : 'Something went wrong while processing this file.',
        });
      }
    },
    [onDone, patchJob],
  );

  const processFiles = useCallback(
    async (files: File[]) => {
      await Promise.all(files.map((f) => processFile(f)));
    },
    [processFile],
  );

  const dismissJob = useCallback((id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
  }, []);

  return { jobs, processFiles, engine: provider.engine, providerName: provider.name };
}
