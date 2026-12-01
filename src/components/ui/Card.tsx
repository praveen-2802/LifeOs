import { type ReactNode } from 'react';
import { motion } from 'motion/react';

export function Card({
  children,
  className = '',
  hoverable = false,
}: {
  children: ReactNode;
  className?: string;
  hoverable?: boolean;
}) {
  return (
    <motion.div
      whileHover={hoverable ? { y: -3, transition: { duration: 0.2 } } : undefined}
      className={`bg-card border border-line rounded-2xl shadow-soft ${hoverable ? 'hover:shadow-lifted' : ''} transition-shadow ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4 mb-4">
      <div>
        <h2 className="font-heading text-lg font-bold text-ink">{title}</h2>
        {subtitle && <p className="text-sm text-ink-soft mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

const badgeStyles = {
  sage: 'bg-sage-100 text-sage-700',
  champagne: 'bg-champagne-100 text-champagne-500',
  neutral: 'bg-mist text-ink-soft',
  danger: 'bg-red-50 text-err',
  success: 'bg-sage-100 text-ok',
  warning: 'bg-amber-50 text-warn',
} as const;

export function Badge({
  tone = 'neutral',
  children,
  className = '',
}: {
  tone?: keyof typeof badgeStyles;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeStyles[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: 'low' | 'medium' | 'high' }) {
  const map = {
    low: { tone: 'neutral', label: 'Low' },
    medium: { tone: 'champagne', label: 'Medium' },
    high: { tone: 'danger', label: 'High' },
  } as const;
  return <Badge tone={map[priority].tone}>{map[priority].label}</Badge>;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        className="w-14 h-14 rounded-2xl bg-mist border border-line flex items-center justify-center text-sage-600 mb-4"
      >
        {icon}
      </motion.div>
      <h3 className="font-heading font-bold text-ink">{title}</h3>
      <p className="text-sm text-ink-soft mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
