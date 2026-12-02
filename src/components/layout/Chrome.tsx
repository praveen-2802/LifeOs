import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  FileText,
  History,
  LayoutDashboard,
  BellRing,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type PageId =
  | 'dashboard'
  | 'upload'
  | 'documents'
  | 'reminders'
  | 'calendar'
  | 'history'
  | 'settings';

export const NAV_ITEMS: Array<{ id: PageId; label: string; icon: LucideIcon }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload & Analyze', icon: Upload },
  { id: 'documents', label: 'My Documents', icon: FileText },
  { id: 'reminders', label: 'Smart Reminders', icon: BellRing },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  page,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  overdueCount,
}: {
  page: PageId;
  onNavigate: (p: PageId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  overdueCount: number;
}) {
  const collapsedRef = useRef(collapsed);
  collapsedRef.current = collapsed;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCloseMobile]);

  const content = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className={`flex items-center gap-2.5 px-4 h-16 ${collapsed && !isMobile ? 'justify-center px-0' : ''}`}>
        <div className="w-9 h-9 rounded-xl bg-sage-500 flex items-center justify-center shrink-0">
          <svg width="18" height="18" viewBox="0 0 32 32" fill="none">
            <path d="M10 9h8a4 4 0 0 1 0 8h-8zm0 8h10a4 4 0 0 1 0 8H10z" stroke="#FAF9F6" strokeWidth="2.4" strokeLinejoin="round" />
          </svg>
        </div>
        {(!collapsed || isMobile) && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="font-heading font-extrabold text-[15px] text-ink whitespace-nowrap"
          >
            LifeOS
          </motion.span>
        )}
        {isMobile && (
          <button
            onClick={onCloseMobile}
            className="ml-auto p-2 rounded-lg text-ink-soft hover:bg-mist cursor-pointer"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active = page === item.id;
          const Icon = item.icon;
          const label = (
            <>
              <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
              {item.id === 'reminders' && overdueCount > 0 && (!collapsed || isMobile) && (
                <span className="ml-auto text-[10px] font-bold bg-err/10 text-err rounded-full px-2 py-0.5">
                  {overdueCount}
                </span>
              )}
            </>
          );

          return (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.id);
                if (isMobile) onCloseMobile();
              }}
              className={`relative w-full flex items-center gap-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                collapsed && !isMobile ? 'px-0 justify-center h-10' : 'px-3 py-2.5'
              } ${
                active
                  ? 'text-sage-700'
                  : 'text-ink-soft hover:text-ink hover:bg-mist'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={isMobile ? undefined : 'nav-pill'}
                  className="absolute inset-0 bg-sage-100 rounded-xl border border-sage-200"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}
              <span className="relative flex items-center gap-3 w-full">{label}</span>
              {collapsed && !isMobile && (
                <span className="absolute left-full ml-2 px-2 py-1 rounded-md bg-ink text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-0 pointer-events-none z-50 nav-tooltip" data-tooltip={item.label} />
              )}
            </button>
          );
        })}
      </nav>

      {!isMobile && (
        <div className="px-3 pb-4">
          <button
            onClick={onToggleCollapse}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-ink-soft hover:text-ink hover:bg-mist transition-colors cursor-pointer"
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 248 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="hidden md:flex flex-col shrink-0 h-screen sticky top-0 bg-card border-r border-line z-20"
      >
        {content(false)}
      </motion.aside>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="md:hidden fixed inset-0 z-40">
            <motion.div
              className="absolute inset-0 bg-ink/30"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
            />
            <motion.aside
              className="absolute left-0 top-0 bottom-0 w-64 bg-card border-r border-line"
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            >
              {content(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

export function TopBar({
  title,
  onOpenMobile,
  onNavigate,
  notificationCount,
  userName,
  userEmail,
  onSignOut,
  children,
}: {
  title: string;
  onOpenMobile: () => void;
  onNavigate: (p: PageId) => void;
  notificationCount: number;
  userName: string;
  userEmail: string;
  onSignOut: () => void;
  children?: React.ReactNode;
}) {
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const initials = (userName.trim() || userEmail)
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 h-16 bg-ivory/90 backdrop-blur border-b border-line flex items-center gap-3 px-4 md:px-8">
      <button
        onClick={onOpenMobile}
        className="md:hidden p-2 -ml-2 rounded-lg text-ink-soft hover:bg-mist cursor-pointer"
        aria-label="Open menu"
      >
        <PanelLeftOpen size={20} />
      </button>

      <motion.h1
        key={title}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="font-heading font-bold text-base md:text-lg text-ink whitespace-nowrap"
      >
        {title}
      </motion.h1>

      {children && <div className="hidden sm:block flex-1 px-4">{children}</div>}
      {!children && <div className="flex-1" />}

      <div className="flex items-center gap-2">
        <div className="relative">
          <button
            onClick={() => setBellOpen((v) => !v)}
            className="relative p-2.5 rounded-xl border border-line bg-card text-ink-soft hover:text-ink hover:bg-mist transition-colors cursor-pointer"
            aria-label="Notifications"
          >
            <BellRing size={17} />
            {notificationCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-err text-white text-[10px] font-bold flex items-center justify-center px-1">
                {notificationCount}
              </span>
            )}
          </button>
          <AnimatePresence>
            {bellOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setBellOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 mt-2 w-72 bg-card border border-line rounded-2xl shadow-modal z-20 p-2"
                >
                  <p className="text-xs font-semibold text-ink-soft px-3 py-2">
                    {notificationCount > 0
                      ? `${notificationCount} reminder${notificationCount > 1 ? 's' : ''} need attention`
                      : 'You are all caught up'}
                  </p>
                  <button
                    onClick={() => {
                      setBellOpen(false);
                      onNavigate('reminders');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-sm text-ink hover:bg-mist transition-colors cursor-pointer"
                  >
                    View smart reminders
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <div className="relative flex items-center gap-2.5 pl-1">
          <div className="hidden lg:block leading-tight text-right">
            <p className="text-sm font-semibold text-ink">{userName}</p>
            <p className="text-[11px] text-ink-soft">{userEmail}</p>
          </div>
          <button
            onClick={() => setProfileOpen((v) => !v)}
            className="w-9 h-9 rounded-full bg-champagne-300 text-ink font-heading font-bold text-sm flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-champagne-200 transition"
            aria-label="Account menu"
          >
            {initials || 'U'}
          </button>
          <AnimatePresence>
            {profileOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 top-11 w-64 bg-card border border-line rounded-2xl shadow-modal z-20 p-2"
                >
                  <div className="px-3 py-2 border-b border-line mb-1">
                    <p className="text-sm font-semibold text-ink truncate">{userName}</p>
                    <p className="text-xs text-ink-soft truncate">{userEmail}</p>
                  </div>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('settings');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-sm text-ink hover:bg-mist transition-colors cursor-pointer"
                  >
                    Settings
                  </button>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      onSignOut();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-sm text-err hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    Sign out
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search documents and reminders…',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative max-w-md w-full">
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-9 pl-9 pr-3 rounded-xl bg-card border border-line text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-sage-200 focus:border-sage-300 transition"
      />
    </div>
  );
}
