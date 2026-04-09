import { cn } from '../../lib/utils'
import { getSeverityTokens } from '../../lib/severity'
import type { Severity, Priority } from '../../types'

// ── SeverityBadge ─────────────────────────────────────────────
interface SeverityBadgeProps {
  severity: Severity
  size?: 'sm' | 'md'
  className?: string
}

export function SeverityBadge({ severity, size = 'md', className }: SeverityBadgeProps) {
  const safe: Severity = (['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'OK'] as Severity[]).includes(severity)
    ? severity : 'LOW'
  const t = getSeverityTokens(safe)
  return (
    <span className={cn(
      'inline-flex items-center font-mono font-bold tracking-widest uppercase border',
      size === 'sm'
        ? 'text-[8px] px-1.5 py-[2px] rounded-[2px]'
        : 'text-[9px] px-2 py-[2px] rounded-[2px]',
      t.pill, t.pillBg, t.pillBorder,
      className
    )}>
      {severity}
    </span>
  )
}

// ── PriorityBadge ─────────────────────────────────────────────
interface PriorityBadgeProps {
  priority: Priority
  className?: string
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const colors: Record<Priority, string> = {
    P0: 'text-[#ef4444] bg-tv-sev-crit-bg border-[#7f1d1d]',
    P1: 'text-[#f97316] bg-tv-sev-high-bg border-[#7c2d12]',
    P2: 'text-[#f59e0b] bg-tv-sev-med-bg border-[#78350f]',
  }
  return (
    <span className={cn(
      'inline-flex items-center font-mono font-bold text-[10px] px-1.5 py-[2px] rounded-[2px] border',
      colors[priority],
      className
    )}>
      {priority}
    </span>
  )
}

// ── FindingIdBadge ─────────────────────────────────────────────
interface FindingIdBadgeProps {
  id: string
  onClick?: () => void
  className?: string
}

export function FindingIdBadge({ id, onClick, className }: FindingIdBadgeProps) {
  return (
    <span
      onClick={onClick}
      className={cn(
        'inline-flex items-center font-mono font-bold text-[11px] px-1.5 py-[2px] rounded-[2px]',
        'text-tv-accent-text bg-tv-accent-bg border border-tv-accent',
        onClick && 'cursor-pointer hover:bg-tv-accent-hover transition-colors',
        className
      )}
    >
      {id}
    </span>
  )
}

// ── TechniqueBadge ─────────────────────────────────────────────
interface TechniqueBadgeProps {
  id: string
  className?: string
}

export function TechniqueBadge({ id, className }: TechniqueBadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center font-mono text-[9px] px-1.5 py-[2px] rounded-[2px]',
      'text-tv-text-muted bg-tv-bg-base border border-tv-border',
      className
    )}>
      {id}
    </span>
  )
}

// ── MonoText ─────────────────────────────────────────────
interface MonoTextProps {
  children: React.ReactNode
  size?: 'xs' | 'sm' | 'base'
  className?: string
}

export function MonoText({ children, size = 'sm', className }: MonoTextProps) {
  const sizes = { xs: 'text-[10px]', sm: 'text-[11px]', base: 'text-[12px]' }
  return (
    <span className={cn('font-mono', sizes[size], className)}>
      {children}
    </span>
  )
}

// ── EvidenceBlock ─────────────────────────────────────────────
interface EvidenceBlockProps {
  quote: string
  sourceDoc: string
  className?: string
}

export function EvidenceBlock({ quote, sourceDoc, className }: EvidenceBlockProps) {
  return (
    <div className={cn('bg-tv-bg-base border border-tv-border rounded-[2px] p-3', className)}>
      <p className="text-[11px] italic text-tv-text-secondary leading-relaxed border-l-2 border-[#2563eb] pl-2.5">
        "{quote}"
      </p>
      <span className="inline-flex mt-2 font-mono text-[9px] text-tv-text-muted bg-tv-bg-raised border border-tv-border rounded-[2px] px-1.5 py-0.5">
        {sourceDoc}
      </span>
    </div>
  )
}

// ── ProgressBar ─────────────────────────────────────────────
interface ProgressBarProps {
  value: number
  max: number
  severity?: Severity
  height?: number
  className?: string
}

export function ProgressBar({ value, max, severity = 'OK', height = 3, className }: ProgressBarProps) {
  const t = getSeverityTokens(severity)
  const pct = Math.round((value / max) * 100)
  return (
    <div className={cn('bg-tv-bg-hover rounded-none overflow-hidden', className)} style={{ height }}>
      <div className={cn('h-full rounded-none transition-all', t.bar)} style={{ width: `${pct}%` }} />
    </div>
  )
}

// ── ScoreDisplay ─────────────────────────────────────────────
interface ScoreDisplayProps {
  likelihood: number
  impact: number
  className?: string
}

export function ScoreDisplay({ likelihood, impact, className }: ScoreDisplayProps) {
  const score = likelihood * impact
  let color = 'text-[#22c55e]'
  if (score >= 16) color = 'text-[#ef4444]'
  else if (score >= 9) color = 'text-[#f97316]'
  else if (score >= 4) color = 'text-[#f59e0b]'

  return (
    <div className={cn('flex flex-col items-end', className)}>
      <span className={cn('font-mono font-bold text-[12px]', color)}>
        {likelihood}×{impact}={score}
      </span>
      <span className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">Risk Score</span>
    </div>
  )
}

// ── SectionHeading ─────────────────────────────────────────────
// Document-style heading: inline section number + title + ruled bottom border
interface SectionHeadingProps {
  number: number
  title: string
  subtitle?: string
  children?: React.ReactNode
  className?: string
  severity?: Severity
}

export function SectionHeading({ number, title, subtitle, children, className, severity }: SectionHeadingProps) {
  const severityColor: Record<string, string> = {
    CRITICAL: 'border-l-[#dc2626]',
    HIGH:     'border-l-[#ea580c]',
    MEDIUM:   'border-l-[#d97706]',
    LOW:      'border-l-[#16a34a]',
  }
  const borderL = severity ? severityColor[severity] : 'border-l-transparent'

  return (
    <div className={cn('mb-5', className)}>
      <div className={cn('border-b border-tv-border pb-3 border-l-[3px] pl-3', borderL)}>
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-[9px] text-tv-text-subtle select-none tracking-[0.12em]">
              {String(number).padStart(2, '0')}
            </span>
            <h2 className="text-[16px] font-bold text-tv-text-primary tracking-tight leading-none">{title}</h2>
          </div>
          {children}
        </div>
        {subtitle && (
          <p className="text-[11px] text-tv-text-muted mt-1.5 leading-snug">{subtitle}</p>
        )}
      </div>
    </div>
  )
}

// ── StatusBadge ─────────────────────────────────────────────
interface StatusBadgeProps {
  status: string
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const colors: Record<string, string> = {
    'Open':        'text-[#ef4444] bg-tv-sev-crit-bg border-[#7f1d1d]',
    'In Progress': 'text-[#3b82f6] bg-tv-accent-bg border-tv-accent',
    'Complete':    'text-[#22c55e] bg-tv-sev-low-bg border-[#14532d]',
    'Deferred':    'text-tv-text-muted bg-tv-bg-raised border-tv-border',
  }
  return (
    <span className={cn(
      'inline-flex items-center text-[9px] font-bold uppercase tracking-widest px-1.5 py-[2px] rounded-[2px] border',
      colors[status] || 'text-tv-text-secondary bg-tv-bg-raised border-tv-border',
      className
    )}>
      {status}
    </span>
  )
}

// ── ComplianceStatusBadge ─────────────────────────────────────────────
interface ComplianceStatusBadgeProps {
  status: string
  className?: string
}

export function ComplianceStatusBadge({ status, className }: ComplianceStatusBadgeProps) {
  const colors: Record<string, string> = {
    'NOT STARTED': 'text-[#ef4444]',
    'AT RISK':     'text-[#ef4444]',
    'GAPS':        'text-[#f97316]',
    'PARTIAL':     'text-[#f97316]',
    'IN PROGRESS': 'text-[#f59e0b]',
    'IMPLEMENTED': 'text-[#22c55e]',
  }
  return (
    <span className={cn('text-[10px] font-bold uppercase tracking-wider', colors[status] || 'text-tv-text-secondary', className)}>
      {status}
    </span>
  )
}

// ── Skeleton ─────────────────────────────────────────────
interface SkeletonProps {
  className?: string
}

export function Skeleton({ className }: SkeletonProps) {
  return <div className={cn('animate-pulse bg-tv-bg-raised rounded-[2px]', className)} />
}

// ── Divider ─────────────────────────────────────────────
export function Divider({ className }: { className?: string }) {
  return <div className={cn('border-t border-tv-border my-8', className)} />
}

// ── SeverityDot ─────────────────────────────────────────────
// Small colored dot for inline severity indication
export function SeverityDot({ severity, className }: { severity: Severity; className?: string }) {
  const colors: Record<Severity, string> = {
    CRITICAL: 'bg-[#dc2626]',
    HIGH:     'bg-[#ea580c]',
    MEDIUM:   'bg-[#d97706]',
    LOW:      'bg-[#16a34a]',
    OK:       'bg-[#16a34a]',
  }
  return (
    <span className={cn('inline-block w-1.5 h-1.5 rounded-full flex-shrink-0', colors[severity], className)} />
  )
}

// ── RuledTableRow ─────────────────────────────────────────────
// Standard ruled table row wrapper for data tables
interface RuledTableRowProps {
  children: React.ReactNode
  onClick?: () => void
  severity?: Severity
  className?: string
}

export function RuledTableRow({ children, onClick, severity, className }: RuledTableRowProps) {
  const borderL: Record<Severity, string> = {
    CRITICAL: 'border-l-[#dc2626]',
    HIGH:     'border-l-[#ea580c]',
    MEDIUM:   'border-l-[#d97706]',
    LOW:      'border-l-[#16a34a]',
    OK:       'border-l-[#16a34a]',
  }
  const bLeft = severity ? borderL[severity] : 'border-l-transparent'
  return (
    <div
      onClick={onClick}
      className={cn(
        'flex items-center gap-4 px-4 py-2.5 border-b border-tv-border last:border-b-0 border-l-[2px] transition-colors',
        bLeft,
        onClick && 'cursor-pointer hover:bg-tv-bg-hover',
        className
      )}
    >
      {children}
    </div>
  )
}
