// @ts-expect-error mammoth.browser ships without type declarations
import mammothRaw from 'mammoth/mammoth.browser';

export async function extractDocx(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const result = await mammothRaw.extractRawText({ arrayBuffer: buffer });
  return result.value as string;
}
