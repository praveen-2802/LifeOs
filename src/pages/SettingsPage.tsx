import { useState } from 'react';
import { motion } from 'motion/react';
import { Bell, Database, FileStack, ShieldCheck, User } from 'lucide-react';
import { Card, SectionHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useStore } from '@/hooks/useStore';
import { supabaseConfigured } from '@/lib/supabase';

function Toggle({ checked, onChange, label, description }: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5">
      <div>
        <p className="text-sm font-semibold text-ink">{label}</p>
        <p className="text-xs text-ink-soft mt-0.5">{description}</p>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
          checked ? 'bg-sage-500' : 'bg-line'
        }`}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
          className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-soft ${checked ? 'right-0.5' : 'left-0.5'}`}
        />
      </button>
    </div>
  );
}

export function SettingsPage() {
  const { documents, refresh } = useStore();
  const [notifyBefore, setNotifyBefore] = useState(true);
  const [autoSuggest, setAutoSuggest] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-ink">Settings</h1>
        <p className="text-ink-soft mt-1 text-sm">Preferences for your LifeOS workspace.</p>
      </div>

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <Card className="p-5">
          <SectionHeader title="Profile" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-champagne-300 flex items-center justify-center font-heading font-bold text-ink">
              DU
            </div>
            <div>
              <p className="font-semibold text-ink text-sm">Demo User</p>
              <p className="text-xs text-ink-soft">Free plan · 25 MB max per upload</p>
            </div>
          </div>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.06 }}>
        <Card className="p-5">
          <SectionHeader title="Notifications" />
          <div className="divide-y divide-line">
            <Toggle
              checked={notifyBefore}
              onChange={setNotifyBefore}
              label="Alert me before deadlines"
              description="Show a notification badge when a reminder is coming due."
            />
            <Toggle
              checked={autoSuggest}
              onChange={setAutoSuggest}
              label="Suggest reminders automatically"
              description="After analysis, propose reminders for detected deadlines and action items."
            />
            <Toggle
              checked={weeklyDigest}
              onChange={setWeeklyDigest}
              label="Weekly digest"
              description="A weekly summary of upcoming deadlines and completed tasks."
            />
          </div>
          <p className="text-[11px] text-ink-faint mt-3 flex items-center gap-1.5">
            <Bell size={12} />
            Notification preferences apply to in-app alerts in this workspace.
          </p>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.12 }}>
        <Card className="p-5">
          <SectionHeader title="Data & storage" />
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-xl border border-line bg-mist/60 px-4 py-3">
              <Database size={17} className="text-sage-600 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-ink">Cloud storage {supabaseConfigured ? 'connected' : 'not connected'}</p>
                <p className="text-xs text-ink-soft">
                  {supabaseConfigured
                    ? 'Your documents and reminders are saved securely and sync automatically.'
                    : 'Connect storage to keep your data between visits.'}
                </p>
              </div>
              <ShieldCheck size={17} className={supabaseConfigured ? 'text-ok' : 'text-ink-faint'} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <FileStack size={17} className="text-sage-600" />
                <p className="text-sm text-ink-soft">
                  <span className="font-semibold text-ink">{documents.length}</span> document{documents.length === 1 ? '' : 's'} stored
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                disabled={refreshing}
                onClick={async () => {
                  setRefreshing(true);
                  await refresh();
                  setRefreshing(false);
                }}
              >
                {refreshing ? 'Refreshing…' : 'Refresh data'}
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.18 }}>
        <Card className="p-5">
          <SectionHeader title="About" />
          <p className="text-sm text-ink-soft leading-relaxed">
            LifeOS reads your documents, identifies what they are, explains them in plain language,
            and keeps track of what matters — deadlines, action items and follow-ups. Document text
            may be processed by an external AI provider through a secure server connection; your API
            keys are never stored in the app. Only the extracted text and results are saved.
          </p>
          <p className="text-xs text-ink-faint mt-3">Version 1.0.0</p>
        </Card>
      </motion.div>
    </div>
  );
}
