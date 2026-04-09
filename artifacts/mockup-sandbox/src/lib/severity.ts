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
        pillBg: 'bg-[#1f0a0d]',
        pillBorder: 'border-[#7f1d1d]',
        text: 'text-[#dc2626]',
        textBright: 'text-[#ef4444]',
        border: 'border-[#7f1d1d]',
        bg: 'bg-[#1a0608]',
        bgCard: 'bg-[#1f0a0d]',
        bar: 'bg-[#dc2626]',
        accent: 'bg-[#dc2626]',
        label: 'CRITICAL',
      }
    case 'HIGH':
      return {
        pill: 'text-[#f97316]',
        pillBg: 'bg-[#1c1002]',
        pillBorder: 'border-[#7c2d12]',
        text: 'text-[#ea580c]',
        textBright: 'text-[#f97316]',
        border: 'border-[#7c2d12]',
        bg: 'bg-[#170c02]',
        bgCard: 'bg-[#1c1002]',
        bar: 'bg-[#ea580c]',
        accent: 'bg-[#ea580c]',
        label: 'HIGH',
      }
    case 'MEDIUM':
      return {
        pill: 'text-[#f59e0b]',
        pillBg: 'bg-[#1a1408]',
        pillBorder: 'border-[#78350f]',
        text: 'text-[#d97706]',
        textBright: 'text-[#f59e0b]',
        border: 'border-[#78350f]',
        bg: 'bg-[#171206]',
        bgCard: 'bg-[#1a1408]',
        bar: 'bg-[#d97706]',
        accent: 'bg-[#d97706]',
        label: 'MEDIUM',
      }
    case 'LOW':
      return {
        pill: 'text-[#22c55e]',
        pillBg: 'bg-[#03160a]',
        pillBorder: 'border-[#14532d]',
        text: 'text-[#16a34a]',
        textBright: 'text-[#22c55e]',
        border: 'border-[#14532d]',
        bg: 'bg-[#021208]',
        bgCard: 'bg-[#03160a]',
        bar: 'bg-[#16a34a]',
        accent: 'bg-[#16a34a]',
        label: 'LOW',
      }
    case 'OK':
      return {
        pill: 'text-[#22c55e]',
        pillBg: 'bg-[#03160a]',
        pillBorder: 'border-[#14532d]',
        text: 'text-[#16a34a]',
        textBright: 'text-[#22c55e]',
        border: 'border-[#14532d]',
        bg: 'bg-[#021208]',
        bgCard: 'bg-[#03160a]',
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
