import type { Severity } from '../types'

export const SEVERITY_ORDER: Record<Severity, number> = {
  CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1, OK: 0
}

export interface SeverityTokens {
  pill: string
  pillBg: string
  pillBorder: string
  text: string
  textBright: string
  border: string
  bg: string
  bgCard: string
  bar: string
  accent: string
  label: string
}

export function getSeverityTokens(severity: Severity): SeverityTokens {
  switch (severity) {
    case 'CRITICAL':
      return {
        pill: 'text-[#ef4444]',
        pillBg: 'bg-tv-sev-crit-bg',
        pillBorder: 'border-[#7f1d1d]',
        text: 'text-[#dc2626]',
        textBright: 'text-[#ef4444]',
        border: 'border-[#7f1d1d]',
        bg: 'bg-tv-sev-crit-bg',
        bgCard: 'bg-tv-sev-crit-bg',
        bar: 'bg-[#dc2626]',
        accent: 'bg-[#dc2626]',
        label: 'CRITICAL',
      }
    case 'HIGH':
      return {
        pill: 'text-[#f97316]',
        pillBg: 'bg-tv-sev-high-bg',
        pillBorder: 'border-[#7c2d12]',
        text: 'text-[#ea580c]',
        textBright: 'text-[#f97316]',
        border: 'border-[#7c2d12]',
        bg: 'bg-tv-sev-high-bg',
        bgCard: 'bg-tv-sev-high-bg',
        bar: 'bg-[#ea580c]',
        accent: 'bg-[#ea580c]',
        label: 'HIGH',
      }
    case 'MEDIUM':
      return {
        pill: 'text-[#f59e0b]',
        pillBg: 'bg-tv-sev-med-bg',
        pillBorder: 'border-[#78350f]',
        text: 'text-[#d97706]',
        textBright: 'text-[#f59e0b]',
        border: 'border-[#78350f]',
        bg: 'bg-tv-sev-med-bg',
        bgCard: 'bg-tv-sev-med-bg',
        bar: 'bg-[#d97706]',
        accent: 'bg-[#d97706]',
        label: 'MEDIUM',
      }
    case 'LOW':
      return {
        pill: 'text-[#22c55e]',
        pillBg: 'bg-tv-sev-low-bg',
        pillBorder: 'border-[#14532d]',
        text: 'text-[#16a34a]',
        textBright: 'text-[#22c55e]',
        border: 'border-[#14532d]',
        bg: 'bg-tv-sev-low-bg',
        bgCard: 'bg-tv-sev-low-bg',
        bar: 'bg-[#16a34a]',
        accent: 'bg-[#16a34a]',
        label: 'LOW',
      }
    case 'OK':
      return {
        pill: 'text-[#22c55e]',
        pillBg: 'bg-tv-sev-low-bg',
        pillBorder: 'border-[#14532d]',
        text: 'text-[#16a34a]',
        textBright: 'text-[#22c55e]',
        border: 'border-[#14532d]',
        bg: 'bg-tv-sev-low-bg',
        bgCard: 'bg-tv-sev-low-bg',
        bar: 'bg-[#16a34a]',
        accent: 'bg-[#16a34a]',
        label: 'OK',
      }
  }
}

export function scoreToSeverity(score: number): Severity {
  if (score >= 16) return 'CRITICAL'
  if (score >= 9) return 'HIGH'
  if (score >= 4) return 'MEDIUM'
  return 'LOW'
}

export function domainScoreToSeverity(score: number): Severity {
  if (score <= 4) return 'CRITICAL'
  if (score <= 6) return 'HIGH'
  if (score <= 7) return 'MEDIUM'
  return 'OK'
}

export function timelineToSeverity(timeline: string): Severity {
  if (timeline.includes('0–30')) return 'CRITICAL'
  if (timeline.includes('30–90')) return 'HIGH'
  return 'MEDIUM'
}

export function complianceStatusToSeverity(status: string): Severity {
  if (status === 'NOT STARTED' || status === 'AT RISK') return 'CRITICAL'
  if (status === 'GAPS' || status === 'PARTIAL') return 'HIGH'
  if (status === 'IN PROGRESS') return 'MEDIUM'
  return 'OK'
}
