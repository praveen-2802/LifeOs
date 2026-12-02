import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import {
  Sidebar,
  TopBar,
  SearchInput,
  type PageId,
} from '@/components/layout/Chrome';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { AppStoreProvider, useStore } from '@/hooks/useStore';
import { LoginPage } from '@/pages/LoginPage';
import { HelpChatWidget } from '@/components/chat/HelpChatWidget';
import { DashboardPage } from '@/pages/DashboardPage';
import { UploadPage } from '@/pages/UploadPage';
import { DocumentsPage } from '@/pages/DocumentsPage';
import { RemindersPage } from '@/pages/RemindersPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { daysUntil } from '@/lib/types';

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Dashboard',
  upload: 'Upload & Analyze',
  documents: 'My Documents',
  reminders: 'Smart Reminders',
  calendar: 'Calendar',
  history: 'History',
  settings: 'Settings',
};

function Shell() {
  const [page, setPage] = useState<PageId>('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');
  const { reminders } = useStore();
  const { user, signOut } = useAuth();

  const overdueCount = reminders.filter(
    (r) => r.status === 'upcoming' && daysUntil(r.due_date) < 0,
  ).length;

  const searchOnDocuments = ['documents', 'history'].includes(page);

  const displayName =
    ((user?.user_metadata?.full_name as string | undefined) || '').trim() ||
    user?.email?.split('@')[0] ||
    'there';

  return (
    <div className="flex min-h-screen bg-ivory">
      <Sidebar
        page={page}
        onNavigate={setPage}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        overdueCount={overdueCount}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          title={PAGE_TITLES[page]}
          onOpenMobile={() => setMobileOpen(true)}
          onNavigate={setPage}
          notificationCount={overdueCount}
          userName={displayName}
          userEmail={user?.email ?? ''}
          onSignOut={() => void signOut()}
        >
          {searchOnDocuments && <SearchInput value={search} onChange={setSearch} />}
        </TopBar>

        <main className="flex-1 px-4 md:px-8 py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
            >
              {page === 'dashboard' && (
                <DashboardPage onNavigate={setPage} onViewDocument={() => setPage('documents')} />
              )}
              {page === 'upload' && <UploadPage />}
              {page === 'documents' && <DocumentsPage onAnalyzeNew={() => setPage('upload')} />}
              {page === 'reminders' && <RemindersPage />}
              {page === 'calendar' && <CalendarPage />}
              {page === 'history' && <HistoryPage />}
              {page === 'settings' && <SettingsPage />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <HelpChatWidget />
    </div>
  );
}

function Gate() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory flex flex-col items-center justify-center gap-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-12 h-12 rounded-2xl bg-sage-500 flex items-center justify-center shadow-soft"
        >
          <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
            <path d="M10 9h8a4 4 0 0 1 0 8h-8zm0 8h10a4 4 0 0 1 0 8H10z" stroke="#FAF9F6" strokeWidth="2.4" strokeLinejoin="round" />
          </svg>
        </motion.div>
        <Loader2 size={18} className="text-sage-500 animate-spin" />
        <p className="text-sm text-ink-soft">Loading LifeOS…</p>
      </div>
    );
  }

  if (!user) return <LoginPage />;
  return <Shell />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppStoreProvider>
        <Gate />
      </AppStoreProvider>
    </AuthProvider>
  );
}
