import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Sidebar,
  TopBar,
  SearchInput,
  type PageId,
} from '@/components/layout/Chrome';
import { AppStoreProvider, useStore } from '@/hooks/useStore';
import { DashboardPage } from '@/pages/DashboardPage';
import { UploadPage } from '@/pages/UploadPage';
import { DocumentsPage } from '@/pages/DocumentsPage';
import { RemindersPage } from '@/pages/RemindersPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { HelpChatWidget } from '@/components/chat/HelpChatWidget';
import { daysUntil } from '@/lib/types';
import type { DocumentItem } from '@/lib/types';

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
  const { reminders, documents } = useStore();

  const overdueCount = reminders.filter(
    (r) => r.status === 'upcoming' && daysUntil(r.due_date) < 0,
  ).length;

  const searchOnDocuments = ['documents', 'history'].includes(page);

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

export default function App() {
  return (
    <AppStoreProvider>
      <Shell />
    </AppStoreProvider>
  );
}
