import { useState } from 'react';
import { motion } from 'motion/react';
import {
  CalendarClock,
  ListChecks,
  ScanText,
  Sparkles,
  AlertTriangle,
  Eye,
  EyeOff,
  Building2,
  BadgeCheck,
  ShieldCheck,
  Wand2,
  Database,
} from 'lucide-react';
import type { Analysis, DocumentCategory, ExtractedField } from '@/lib/types';
import { formatDate } from '@/lib/types';
import { Badge, Card, PriorityBadge } from '@/components/ui/Card';

const CATEGORY_TONES: Record<DocumentCategory, 'sage' | 'champagne' | 'neutral' | 'danger' | 'warning' | 'success'> = {
  Identity: 'sage',
  Financial: 'champagne',
  Legal: 'neutral',
  Medical: 'danger',
  Education: 'sage',
  Government: 'neutral',
  Business: 'champagne',
  Other: 'neutral',
};

function ConfidenceBar({ confidence }: { confidence: number }) {
  const pct = Math.round(confidence * 100);
  return (
    <div className="flex items-center gap-2.5 min-w-[130px]">
      <div className="flex-1 h-1.5 rounded-full bg-mist overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className={`h-full rounded-full ${pct >= 70 ? 'bg-ok' : pct >= 40 ? 'bg-warn' : 'bg-err'}`}
        />
      </div>
      <span className="text-xs font-semibold text-ink-soft w-9 text-right">{pct}%</span>
    </div>
  );
}

function SensitiveField({ field }: { field: ExtractedField }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-champagne-200 bg-champagne-100/40 px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-champagne-500 flex items-center gap-1">
          {field.label}
          <ShieldCheck size={11} />
        </p>
        <p className="text-sm font-mono font-semibold text-ink mt-0.5">
          {revealed ? field.value.replace(/•/g, '') && field.value : field.value}
        </p>
        {field.storedMasked && (
          <p className="text-[11px] text-ink-faint mt-0.5">Stored masked — the full number is never saved.</p>
        )}
      </div>
      <button
        onClick={() => setRevealed((v) => !v)}
        className="text-xs font-semibold text-sage-600 hover:text-sage-700 transition-colors cursor-pointer flex items-center gap-1 shrink-0"
      >
        {revealed ? <EyeOff size={13} /> : <Eye size={13} />}
        {revealed ? 'Hide' : 'Reveal'}
      </button>
    </div>
  );
}

export function AnalysisResult({ analysis, fileName }: { analysis: Analysis; fileName: string }) {
  const sensitiveFields = (analysis.extractedFields ?? []).filter((f) => f.sensitive);
  const normalFields = (analysis.extractedFields ?? []).filter((f) => !f.sensitive);

  return (
    <div className="space-y-5">
      {/* Identification card */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <Badge tone={CATEGORY_TONES[analysis.category ?? 'Other']}>
              <Sparkles size={11} />
              {analysis.documentType}
            </Badge>
            {analysis.category && <Badge tone="neutral">{analysis.category}</Badge>}
            {analysis.engine === 'external' ? (
              <Badge tone="sage" className="gap-1">
                <Wand2 size={11} /> AI provider analysis
              </Badge>
            ) : (
              <Badge tone="neutral" className="gap-1">
                <Database size={11} /> On-device analysis
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <div className="min-w-[180px]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">Identification confidence</p>
              <div className="mt-1">
                <ConfidenceBar confidence={analysis.confidence ?? 0} />
              </div>
            </div>
            {analysis.organization && (
              <div className="min-w-[180px]">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint flex items-center gap-1">
                  <Building2 size={11} /> Issuing organization
                </p>
                <p className="text-sm font-semibold text-ink mt-0.5">{analysis.organization}</p>
              </div>
            )}
            {analysis.docTitle && (
              <div className="min-w-[180px] max-w-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint flex items-center gap-1">
                  <BadgeCheck size={11} /> Document title
                </p>
                <p className="text-sm font-semibold text-ink mt-0.5 truncate">{analysis.docTitle}</p>
              </div>
            )}
          </div>

          <p className="text-xs text-ink-faint mt-4 flex items-start gap-1.5">
            <ScanText size={12} className="mt-0.5 shrink-0" />
            Identified from the extracted text and OCR of “{fileName}”. You can correct the type if it
            looks wrong.
          </p>
        </Card>
      </motion.div>

      {/* Warnings */}
      {analysis.warnings && analysis.warnings.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.04 }}>
          <Card className="p-5 border-champagne-200 bg-amber-50/50">
            <h3 className="font-heading font-bold text-ink mb-2.5 flex items-center gap-2">
              <AlertTriangle size={16} className="text-warn" />
              Potential warnings
            </h3>
            <ul className="space-y-1.5">
              {analysis.warnings.map((w, i) => (
                <li key={i} className="text-sm text-ink-soft flex gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-warn shrink-0" />
                  {w}
                </li>
              ))}
            </ul>
          </Card>
        </motion.div>
      )}

      {/* Summary */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.08 }}>
        <Card className="p-5">
          <h3 className="font-heading font-bold text-ink mb-2">Summary</h3>
          <p className="text-sm leading-relaxed text-ink-soft">{analysis.summary}</p>
          <div className="mt-4 rounded-xl bg-mist border border-line p-4">
            <p className="text-sm leading-relaxed text-ink">
              <span className="font-semibold">In plain language: </span>
              {analysis.plainExplanation}
            </p>
          </div>
        </Card>
      </motion.div>

      {/* Extracted information */}
      {(sensitiveFields.length > 0 || normalFields.length > 0) && (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.12 }}>
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3 mb-1">
              <h3 className="font-heading font-bold text-ink">Extracted information</h3>
              <span className="text-[11px] text-ink-faint flex items-center gap-1">
                <ShieldCheck size={12} /> Read directly from the document
              </span>
            </div>
            <p className="text-xs text-ink-soft mb-4">
              These values were found verbatim in the document. Sensitive numbers stay masked until you reveal them.
            </p>
            {sensitiveFields.length > 0 && (
              <div className="space-y-2 mb-3">
                {sensitiveFields.map((f, i) => (
                  <SensitiveField key={i} field={f} />
                ))}
              </div>
            )}
            {normalFields.length > 0 && (
              <div className="grid sm:grid-cols-2 gap-2">
                {normalFields.map((f, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + i * 0.04 }}
                    className="rounded-xl border border-line bg-mist/50 px-3.5 py-2.5"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{f.label}</p>
                    <p className="text-sm font-semibold text-ink mt-0.5">{f.value}</p>
                  </motion.div>
                ))}
              </div>
            )}
          </Card>
        </motion.div>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.16 }}>
          <Card className="p-5 h-full">
            <h3 className="font-heading font-bold text-ink mb-3 flex items-center gap-2">
              <ScanText size={16} className="text-sage-600" />
              Key points
            </h3>
            {analysis.keyPoints.length ? (
              <ul className="space-y-2.5">
                {analysis.keyPoints.map((p, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 + i * 0.06 }}
                    className="flex gap-2.5 text-sm text-ink-soft"
                  >
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-sage-400 shrink-0" />
                    {p}
                  </motion.li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-faint">No key points could be extracted.</p>
            )}
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.2 }}>
          <Card className="p-5 h-full">
            <h3 className="font-heading font-bold text-ink mb-3 flex items-center gap-2">
              <ListChecks size={16} className="text-sage-600" />
              Action items
            </h3>
            {analysis.actionItems.length ? (
              <ul className="space-y-2.5">
                {analysis.actionItems.map((a, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.24 + i * 0.06 }}
                    className="flex items-start justify-between gap-3 text-sm text-ink-soft bg-mist/60 border border-line rounded-xl px-3.5 py-2.5"
                  >
                    <span>{a.text}</span>
                    <PriorityBadge priority={a.priority} />
                  </motion.li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-faint">Nothing seems to need your action.</p>
            )}
          </Card>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.24 }}>
        <Card className="p-5">
          <h3 className="font-heading font-bold text-ink mb-3 flex items-center gap-2">
            <CalendarClock size={16} className="text-sage-600" />
            Important dates
          </h3>
          {analysis.keyDates.length ? (
            <div className="grid sm:grid-cols-2 gap-2.5">
              {analysis.keyDates.map((d, i) => (
                <motion.div
                  key={d.date + i}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.28 + i * 0.05 }}
                  className="flex items-start gap-3 rounded-xl border border-line bg-mist/50 px-3.5 py-3"
                >
                  <div className="w-10 h-10 rounded-lg bg-white border border-line flex flex-col items-center justify-center shrink-0">
                    <span className="text-[9px] uppercase tracking-wide text-ink-faint font-semibold">
                      {formatDate(d.date).split(' ')[0]}
                    </span>
                    <span className="text-sm font-bold text-ink leading-none">
                      {d.date.slice(8, 10)}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{formatDate(d.date)}</p>
                    <p className="text-xs text-ink-soft line-clamp-2">{d.label}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-faint">No dates or deadlines were detected in this document.</p>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
