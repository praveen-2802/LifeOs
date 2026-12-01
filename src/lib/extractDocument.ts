import { extractPdf } from './extractPdf';
import { extractDocx } from './extractDocx';
import { fileKind, type DocKind } from './types';

export interface ExtractionResult {
  kind: DocKind;
  text: string;
  pages: number | null;
  previewData: string | null;
}

function downscaleImage(dataUrl: string, maxDim = 720): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function ocrImage(file: File): Promise<ExtractionResult> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.readAsDataURL(file);
  });
  const previewData = await downscaleImage(dataUrl);

  let text = '';
  try {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng');
    const { data } = await worker.recognize(previewData);
    text = data.text ?? '';
    await worker.terminate();
  } catch {
    text = '';
  }

  return { kind: 'image', text, pages: 1, previewData };
}

export async function extractDocument(file: File): Promise<ExtractionResult> {
  const kind = fileKind(file.name, file.type);
  if (!kind) {
    throw new Error('Unsupported file type. Please upload PDF, DOCX, TXT, PNG or JPG.');
  }

  if (kind === 'image') return ocrImage(file);

  if (kind === 'pdf') {
    const { text, pages } = await extractPdf(file);
    return { kind, text, pages, previewData: null };
  }

  if (kind === 'docx') {
    const text = await extractDocx(file);
    return { kind, text, pages: null, previewData: null };
  }

  const text = await file.text();
  return { kind, text, pages: null, previewData: null };
}
