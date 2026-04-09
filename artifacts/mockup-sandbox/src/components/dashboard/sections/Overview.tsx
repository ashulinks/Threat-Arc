import { useCallback } from 'react'
import pptxgen from 'pptxgenjs'
import { REPORT, getKPIValue } from '../../../lib/data'
import { useDispatch } from '../../../store/DashboardStore'
import { SeverityBadge, SectionHeading } from '../Primitives'
import { cn } from '../../../lib/utils'
import type { Severity, Priority } from '../../../types'

const SEV_COLORS: Record<string, string> = {
  CRITICAL: '#dc2626',
  HIGH:     '#ea580c',
  MEDIUM:   '#d97706',
  LOW:      '#16a34a',
  OK:       '#16a34a',
}

const SEV_BORDER_L: Record<string, string> = {
  CRITICAL: 'border-l-[#dc2626]',
  HIGH:     'border-l-[#ea580c]',
  MEDIUM:   'border-l-[#d97706]',
  LOW:      'border-l-[#16a34a]',
  OK:       'border-l-[#16a34a]',
}

function trendColor(t: string) {
  return t.startsWith('↓') ? 'text-[#ef4444]' : t.startsWith('→') ? 'text-tv-text-muted' : 'text-[#22c55e]'
}
function trendArrow(t: string) {
  return t.startsWith('↓') ? '↓' : t.startsWith('→') ? '→' : '↑'
}

// Arc gauge — used ONLY in Domain Risk Register cards
function ArcGauge({ pct, color, label }: { pct: number; color: string; label: string }) {
  const r = 28, cx = 36, cy = 34
  const w = cx * 2, h = cy + 6
  const arcLen = Math.PI * r
  const filled = Math.max(2, pct * arcLen)
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
      <path d={`M ${cx-r},${cy} A ${r},${r} 0 0,1 ${cx+r},${cy}`} fill="none" stroke="var(--tv-bg-raised)" strokeWidth={7} strokeLinecap="round" />
      <path d={`M ${cx-r},${cy} A ${r},${r} 0 0,1 ${cx+r},${cy}`} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeDasharray={`${filled} ${arcLen}`} />
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize={13} fontWeight="700" fontFamily="ui-monospace,monospace" fill={color}>{label}</text>
    </svg>
  )
}

// ── Remediation Timeline — Priority swimlane bar chart ───────────────────────
// Three lanes (P0 / P1 / P2) showing tactic finding counts as horizontal bars.
// Clean, no overlap, click lane to filter Findings by priority.

const LANE_CONFIG = [
  { priority: 'P0' as const, label: 'P0 · Immediate',  window: '0 – 30 days',   color: '#dc2626' },
  { priority: 'P1' as const, label: 'P1 · Short-term', window: '30 – 90 days',  color: '#ea580c' },
  { priority: 'P2' as const, label: 'P2 · Strategic',  window: '90 – 180 days', color: '#d97706' },
]

function RemediationTimeline({ items, onLaneClick }: {
  items: Array<{ priority: string }>
  onLaneClick: (priority: 'P0' | 'P1' | 'P2') => void
}) {
  const counts = { P0: 0, P1: 0, P2: 0 }
  items.forEach(f => {
    if (f.priority === 'P0' || f.priority === 'P1' || f.priority === 'P2') counts[f.priority]++
  })
  const maxCount = Math.max(1, counts.P0, counts.P1, counts.P2)

  return (
    <div className="space-y-3">
      {LANE_CONFIG.map(lane => {
        const total = counts[lane.priority]
        const barPct = Math.round((total / maxCount) * 100)
        return (
          <div
            key={lane.priority}
            className="flex items-center gap-4 px-4 py-3 border border-tv-border cursor-pointer hover:bg-tv-bg-raised transition-colors rounded-[1px]"
            style={{ borderLeftWidth: '3px', borderLeftColor: lane.color }}
            onClick={() => onLaneClick(lane.priority)}
          >
            {/* Priority label */}
            <div className="flex-shrink-0 w-[130px]">
              <div className="font-mono text-[10px] font-bold" style={{ color: lane.color }}>{lane.label}</div>
              <div className="font-mono text-[8px] text-tv-text-subtle mt-0.5">{lane.window}</div>
            </div>
            {/* Bar */}
            <div className="flex-1 bg-tv-bg-raised rounded-[2px] overflow-hidden h-3">
              <div
                className="h-full rounded-[2px] transition-all duration-500"
                style={{ width: `${barPct}%`, backgroundColor: lane.color, opacity: 0.7 }}
              />
            </div>
            {/* Count */}
            <div className="flex-shrink-0 w-20 text-right">
              <span className="font-mono text-[13px] font-bold" style={{ color: lane.color }}>{total}</span>
              <span className="font-mono text-[9px] text-tv-text-muted ml-1">findings</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Collect all page CSS (inline <style> tags + extractable sheets) ─────────
function collectPageCSS(): string {
  const parts: string[] = []
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = Array.from(sheet.cssRules)
      parts.push(rules.map(r => r.cssText).join('\n'))
    } catch {
      // cross-origin sheet — skip
    }
  }
  return parts.join('\n')
}

// ── OverviewSection ──────────────────────────────────────────────────────────
export function OverviewSection() {
  const dispatch = useDispatch()
  const { overview, riskStory, domainScorecards } = REPORT

  const counts = {
    critical: Number(getKPIValue('critical')      ?? 8),
    high:     Number(getKPIValue('high')          ?? 13),
    medium:   Number(getKPIValue('medium')        ?? 11),
    p0:       Number(getKPIValue('p0Items')       ?? 8),
    p1:       Number(getKPIValue('p1Items')       ?? 14),
    p2:       Number(getKPIValue('p2Items')       ?? 9),
    total:    Number(getKPIValue('totalFindings') ?? 35),
  }
  const low = counts.total - counts.critical - counts.high - counts.medium

  function scrollTo(id: string) {
    document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: 'smooth' })
  }

  // Pre-compute domains early so both export functions can reference it
  const domains = ((domainScorecards as { domains?: unknown[] }).domains
    ?? (domainScorecards as unknown[])) as Array<{
    id: string; name: string; score: number; scoreMax: number;
    severity: string; issuesSummary: string; trend: string;
  }>

  // ── Export: open isolated window with only overview HTML + page CSS ────────
  // This avoids blank-line artifacts from hidden sections in the main document.
  const exportOverview = useCallback(() => {
    const el = document.getElementById('section-overview')
    if (!el) return

    const css  = collectPageCSS()
    const html = el.outerHTML
    const dark = document.documentElement.classList.contains('dark')

    const win = window.open('', '_blank', 'width=1400,height=900')
    if (!win) { alert('Allow pop-ups to export the Executive Brief.'); return }

    win.document.write(`<!DOCTYPE html>
<html class="${dark ? 'dark' : ''}">
<head>
<meta charset="utf-8">
<title>AIOP Executive Brief</title>
<style>
${css}
*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;box-sizing:border-box}
html,body{margin:0;padding:0}
body{padding:28px 32px;background:var(--tv-bg-deep,#f8fafc)}
.no-print{display:none!important}
@page{margin:1.5cm;size:A4 landscape}
</style>
</head>
<body>
${html}
</body>
</html>`)
    win.document.close()
    win.focus()
    // Give the browser a moment to finish rendering before invoking print
    setTimeout(() => { win.print(); win.close() }, 600)
  }, [])

  // ── Export: PPTX executive brief ────────────────────────────────────────────
  const exportPPTX = useCallback(() => {
    const pptx = new pptxgen()
    pptx.layout = 'LAYOUT_WIDE'   // 13.33" × 7.5"
    const W = 13.33, H = 7.5

    // ─ Helpers ─────────────────────────────────────────────────────────────
    function addDarkSlide(title: string, subtitle?: string) {
      const slide = pptx.addSlide()
      slide.background = { color: '0f172a' }
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.22, h: H, fill: { color: 'dc2626' }, line: { type: 'none' } })
      slide.addText('THREAT ARC', { x: 0.4, y: 0.3, w: W - 0.6, h: 0.35, fontSize: 9, bold: true, color: '94a3b8', fontFace: 'Courier New', charSpacing: 3 })
      slide.addText(title, { x: 0.4, y: 0.7, w: W - 0.6, h: 0.7, fontSize: 28, bold: true, color: 'FFFFFF', fontFace: 'Calibri' })
      if (subtitle) slide.addText(subtitle, { x: 0.4, y: 1.45, w: W - 0.6, h: 0.35, fontSize: 13, color: '94a3b8', fontFace: 'Calibri' })
      return slide
    }

    function addLightSlide(title: string, subtitle?: string) {
      const slide = pptx.addSlide()
      slide.background = { color: 'f8fafc' }
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: 0.08, fill: { color: 'dc2626' }, line: { type: 'none' } })
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0.08, w: W, h: 0.7, fill: { color: '0f172a' }, line: { type: 'none' } })
      slide.addText('THREAT ARC', { x: 0.4, y: 0.15, w: 3, h: 0.25, fontSize: 8, bold: true, color: '94a3b8', fontFace: 'Courier New', charSpacing: 3 })
      slide.addText(title, { x: 0.4, y: 0.33, w: W - 0.8, h: 0.38, fontSize: 20, bold: true, color: 'FFFFFF', fontFace: 'Calibri' })
      if (subtitle) slide.addText(subtitle, { x: 0.4, y: H - 0.38, w: W - 0.8, h: 0.28, fontSize: 9, color: 'cbd5e1', fontFace: 'Calibri', align: 'left' })
      return slide
    }

    function statBox(slide: ReturnType<typeof pptx.addSlide>, x: number, y: number, w: number, h: number, label: string, value: string | number, color: string) {
      slide.addShape(pptx.ShapeType.rect, { x, y, w, h, fill: { color: '1e293b' }, line: { color: color.replace('#',''), pt: 1 } })
      slide.addText(String(value), { x, y: y + 0.12, w, h: h - 0.28, fontSize: 36, bold: true, color: color.replace('#',''), fontFace: 'Calibri', align: 'center', valign: 'middle' })
      slide.addText(label.toUpperCase(), { x, y: y + h - 0.28, w, h: 0.25, fontSize: 8, bold: true, color: '94a3b8', fontFace: 'Courier New', align: 'center', charSpacing: 2 })
    }

    // ─ Slide 1: Title ───────────────────────────────────────────────────────
    const s1 = addDarkSlide(overview.project, `Enterprise AI Ops Security Assessment  ·  ${overview.assessmentDate}`)
    s1.addText('CONFIDENTIAL · EXECUTIVE BRIEF', {
      x: 0.4, y: H - 0.8, w: W - 0.8, h: 0.28,
      fontSize: 8, bold: true, color: '475569', fontFace: 'Courier New', charSpacing: 3,
    })
    s1.addText(((overview as Record<string, unknown>).executiveSummary as string | undefined)?.substring(0, 220) + '…', {
      x: 0.4, y: 2.0, w: W - 0.8, h: 1.8,
      fontSize: 11, color: 'cbd5e1', fontFace: 'Calibri', paraSpaceAfter: 4,
    })

    // ─ Slide 2: Risk Exposure ─────────────────────────────────────────────
    const s2 = addLightSlide('Risk Exposure Summary', `Assessment scope: ${(overview as Record<string, unknown>).scope as string ?? 'Enterprise AI Agent Stack'}`)
    const bw = 2.4, bh = 1.55, by = 1.35, gap = 0.28
    const bx0 = (W - (bw * 4 + gap * 3)) / 2
    statBox(s2, bx0 + 0*(bw+gap), by, bw, bh, 'Critical', counts.critical, '#dc2626')
    statBox(s2, bx0 + 1*(bw+gap), by, bw, bh, 'High',     counts.high,     '#ea580c')
    statBox(s2, bx0 + 2*(bw+gap), by, bw, bh, 'Medium',   counts.medium,   '#d97706')
    statBox(s2, bx0 + 3*(bw+gap), by, bw, bh, 'Low',      low,             '#16a34a')
    s2.addText(`${counts.total} Total Findings`, {
      x: 0.4, y: 3.22, w: W - 0.8, h: 0.3,
      fontSize: 12, bold: true, color: '0f172a', fontFace: 'Calibri', align: 'center',
    })
    s2.addText(`Priority Distribution:  P0 (Immediate) · ${counts.p0}   P1 (30 days) · ${counts.p1}   P2 (90 days) · ${counts.p2}`, {
      x: 0.4, y: 3.58, w: W - 0.8, h: 0.28,
      fontSize: 11, color: '475569', fontFace: 'Calibri', align: 'center',
    })

    // ─ Slide 3: Top Risk Scenario ─────────────────────────────────────────
    const topScenario = (riskStory as Record<string, unknown>)?.topScenario as { title?: string; description?: string; impacts?: string[] } ?? { title: '', description: '' }
    const s3 = addLightSlide('Top Risk Scenario', 'Highest-impact attack chain identified in assessment')
    s3.addText(topScenario.title ?? '', {
      x: 0.5, y: 1.1, w: W - 1, h: 0.45,
      fontSize: 18, bold: true, color: '0f172a', fontFace: 'Calibri',
    })
    s3.addText(topScenario.description ?? '', {
      x: 0.5, y: 1.62, w: W - 1, h: 2.0,
      fontSize: 11, color: '334155', fontFace: 'Calibri', paraSpaceAfter: 5,
    })
    const topImpacts = topScenario.impacts ?? []
    if (topImpacts.length) {
      s3.addText('Business Impacts:', { x: 0.5, y: 3.72, w: W - 1, h: 0.25, fontSize: 10, bold: true, color: '0f172a', fontFace: 'Calibri' })
      s3.addText(topImpacts.map((imp: string, i: number) => `${i + 1}.  ${imp}`).join('\n'), {
        x: 0.5, y: 4.0, w: W - 1, h: 1.8,
        fontSize: 10, color: '475569', fontFace: 'Calibri', paraSpaceAfter: 4,
      })
    }

    // ─ Slide 4: Domain Scorecard ─────────────────────────────────────────
    const s4 = addLightSlide('Domain Risk Scorecard', 'Security posture by domain — score out of 10')
    const scoreDomains = domains.slice(0, 6)
    const colW = (W - 1.0) / Math.min(scoreDomains.length, 3)
    scoreDomains.forEach((d, i) => {
      const col = i % 3, row = Math.floor(i / 3)
      const cx = 0.5 + col * colW
      const cy = 1.15 + row * 2.2
      const scoreColor = d.severity === 'CRITICAL' ? 'dc2626' : d.severity === 'HIGH' ? 'ea580c' : d.severity === 'MEDIUM' ? 'd97706' : '16a34a'
      s4.addShape(pptx.ShapeType.rect, { x: cx, y: cy, w: colW - 0.25, h: 1.95, fill: { color: '1e293b' }, line: { color: scoreColor, pt: 1 } })
      s4.addText(`${d.score}/${d.scoreMax}`, { x: cx, y: cy + 0.18, w: colW - 0.25, h: 0.65, fontSize: 28, bold: true, color: scoreColor, fontFace: 'Calibri', align: 'center' })
      s4.addText(d.name, { x: cx, y: cy + 0.88, w: colW - 0.25, h: 0.28, fontSize: 10, bold: true, color: 'f1f5f9', fontFace: 'Calibri', align: 'center' })
      s4.addText(d.issuesSummary ?? '', { x: cx, y: cy + 1.18, w: colW - 0.25, h: 0.5, fontSize: 8, color: '94a3b8', fontFace: 'Calibri', align: 'center' })
    })

    // ─ Slide 5: Remediation Roadmap ──────────────────────────────────────
    const s5 = addLightSlide('Prioritized Remediation Roadmap', 'Recommended sequencing based on risk severity and exploitability')
    const phases = [
      { label: 'P0 · IMMEDIATE', count: counts.p0, color: 'dc2626', desc: 'Address within 24–72 hours. Active exploitation risk or critical data exposure.' },
      { label: 'P1 · SHORT-TERM', count: counts.p1, color: 'ea580c', desc: 'Complete within 30 days. High-severity gaps requiring prompt remediation.' },
      { label: 'P2 · MEDIUM-TERM', count: counts.p2, color: 'd97706', desc: 'Complete within 90 days. Medium-severity findings and hardening measures.' },
    ]
    phases.forEach((ph, i) => {
      const px = 0.5 + i * ((W - 1) / 3)
      const pw = (W - 1.5) / 3
      s5.addShape(pptx.ShapeType.rect, { x: px, y: 1.15, w: pw, h: 3.8, fill: { color: '1e293b' }, line: { color: ph.color, pt: 2 } })
      s5.addText(String(ph.count), { x: px, y: 1.3, w: pw, h: 1.0, fontSize: 52, bold: true, color: ph.color, fontFace: 'Calibri', align: 'center' })
      s5.addText(ph.label, { x: px, y: 2.42, w: pw, h: 0.3, fontSize: 9, bold: true, color: ph.color, fontFace: 'Courier New', align: 'center', charSpacing: 1 })
      s5.addText(ph.desc, { x: px + 0.1, y: 2.8, w: pw - 0.2, h: 1.8, fontSize: 9, color: '94a3b8', fontFace: 'Calibri', align: 'center', paraSpaceAfter: 4 })
    })
    s5.addText('All timelines assume adequate resources and no scope changes.', {
      x: 0.4, y: H - 0.38, w: W - 0.8, h: 0.28,
      fontSize: 8, color: '64748b', fontFace: 'Calibri', align: 'right', italic: true,
    })

    pptx.writeFile({ fileName: 'AIOP_Executive_Brief.pptx' })
  }, [counts, low, overview, riskStory, domains])

  // Donut chart
  const DONUT_R = 48, DCX = 64, DCY = 64
  const CIRC = 2 * Math.PI * DONUT_R
  const donutSegs = (() => {
    const raw = [
      { label: 'Critical', val: counts.critical, color: '#dc2626' },
      { label: 'High',     val: counts.high,     color: '#ea580c' },
      { label: 'Medium',   val: counts.medium,   color: '#d97706' },
      { label: 'Low',      val: low,             color: '#16a34a' },
    ]
    let cum = 0
    return raw.map(s => {
      const len = CIRC * (s.val / counts.total)
      const dash = Math.max(0, len - 3)
      const offset = CIRC - cum
      cum += len
      return { ...s, dash, offset }
    })
  })()

  // Findings items for the scatter chart (REPORT.findings is already the flat array)
  const findingItems = REPORT.findings as unknown as Array<{
    tactic: string; likelihood: number; impact: number; score: number; priority: string
  }>

  return (
    <section id="section-overview" className="mb-10">

      {/* ── 1. Heading + Export button ──────────────────────────────────── */}
      <div className="flex items-start justify-between mb-4">
        <SectionHeading
          number={1}
          title="Executive Brief"
          subtitle={`${overview.project}  ·  ${overview.assessmentDate}`}
          severity="CRITICAL"
        />
        {/* Export dropdown — PPTX or PDF */}
        <div className="no-print relative group flex-shrink-0 ml-4 mt-0.5">
          <button className="flex items-center gap-2 px-4 py-2 bg-[#1d4ed8] hover:bg-[#1e40af] text-white transition-colors rounded-[2px] font-mono text-[10px] font-bold uppercase tracking-wider shadow-sm">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M6 1v7M3 5.5l3 3 3-3M1 9v1.5a.5.5 0 00.5.5h9a.5.5 0 00.5-.5V9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Export Brief ▾
          </button>
          <div className="absolute top-full right-0 mt-1 hidden group-hover:flex flex-col min-w-[180px] bg-white border border-slate-200 rounded shadow-xl z-50 overflow-hidden">
            <button
              onClick={exportPPTX}
              className="px-4 py-2.5 text-[11px] text-left text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2.5"
            >
              <span className="font-mono text-[9px] text-[#1d4ed8] bg-blue-50 border border-blue-200 rounded-[2px] px-1.5 py-0.5">.pptx</span>
              PowerPoint Deck
            </button>
            <button
              onClick={exportOverview}
              className="px-4 py-2.5 text-[11px] text-left text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2.5 border-t border-slate-100"
            >
              <span className="font-mono text-[9px] text-[#dc2626] bg-red-50 border border-red-200 rounded-[2px] px-1.5 py-0.5">.pdf</span>
              Print / PDF
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. Critical Risk Exposure banner ───────────────────────────── */}
      <div className="mb-6 flex items-center border border-tv-border border-l-[3px] border-l-[#dc2626] bg-tv-bg-raised overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-r border-tv-border flex-shrink-0">
          <div className="w-1.5 h-5 bg-[#dc2626]" />
          <span className="font-mono text-[10px] font-bold text-[#ef4444] tracking-widest uppercase whitespace-nowrap">
            Critical Risk Exposure
          </span>
        </div>
        <p className="text-[11px] text-tv-text-secondary px-5 py-3 flex-1 leading-snug">
          {overview.alertBanner.description}
        </p>
      </div>

      {/* ── 3. Four KPI Cards ──────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="bg-tv-bg-panel border border-tv-border border-t-[2px] border-t-[#dc2626] px-5 py-4">
          <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">Critical Findings</p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono font-bold text-[32px] leading-none text-[#dc2626]">{counts.critical}</span>
            <span className="font-mono text-[10px] text-tv-text-muted">/ {counts.total}</span>
          </div>
          <p className="text-[10px] text-tv-text-muted mt-1.5">Immediate action · 0–30 days</p>
        </div>

        <div className="bg-tv-bg-panel border border-tv-border border-t-[2px] border-t-[#ea580c] px-5 py-4">
          <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">High Findings</p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono font-bold text-[32px] leading-none text-[#ea580c]">{counts.high}</span>
            <span className="font-mono text-[10px] text-tv-text-muted">/ {counts.total}</span>
          </div>
          <p className="text-[10px] text-tv-text-muted mt-1.5">Escalating exposure window</p>
        </div>

        <div className="bg-tv-bg-panel border border-tv-border border-t-[2px] border-t-[#dc2626] px-5 py-4">
          <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">Downtime Exposure</p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono font-bold text-[24px] leading-none text-[#dc2626]">{overview.downtimeCost}</span>
          </div>
          <p className="text-[10px] text-tv-text-muted mt-1.5">{overview.revenueImpact} revenue at risk</p>
        </div>

        <div className="bg-tv-bg-panel border border-tv-border border-t-[2px] border-t-[#dc2626] px-5 py-4">
          <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">P0 Action Window</p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono font-bold text-[32px] leading-none text-[#dc2626]">{counts.p0}</span>
            <span className="font-mono text-[10px] text-tv-text-muted">items</span>
          </div>
          <button
            onClick={() => { dispatch({ type: 'SET_FINDING_FILTERS', filters: { priority: ['P0'] } }); scrollTo('findings') }}
            className="mt-1.5 font-mono text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors"
          >View P0 findings →</button>
        </div>
      </div>

      {/* ── 4. Main body ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_252px] gap-6">

        {/* Left column */}
        <div className="space-y-5">

          {/* Top Risk Scenario */}
          <div className="border border-tv-border border-l-[3px] border-l-[#ea580c] bg-tv-bg-panel">
            <div className="px-5 pt-4 pb-3 border-b border-tv-border">
              <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-2">Top Risk Scenario</p>
              <h3 className="text-[14px] font-bold text-[#f97316] leading-snug">{riskStory.topRisk}</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 divide-x divide-y divide-tv-border">
              {Object.entries(riskStory.keyMetrics).map(([key, val]) => {
                const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()).trim()
                const isFinancial = key.toLowerCase().includes('financial') || key.toLowerCase().includes('exposure')
                return (
                  <div key={key} className="px-4 py-3">
                    <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">{label}</p>
                    <p className={cn('font-mono text-[11px] font-bold', isFinancial ? 'text-[#ef4444]' : 'text-tv-text-primary')}>
                      {val as string}
                    </p>
                  </div>
                )
              })}
            </div>
            <div className="px-5 py-3 border-t border-tv-border flex items-center gap-4">
              <button onClick={() => scrollTo('attack-path')} className="font-mono text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors">View Attack Path →</button>
              <button onClick={() => scrollTo('findings')} className="font-mono text-[10px] text-tv-text-muted hover:text-tv-text-secondary transition-colors">All {counts.total} Findings →</button>
            </div>
          </div>

          {/* ── Remediation Timeline — Priority swimlane bars ───────────── */}
          <div className="border border-tv-border bg-tv-bg-panel">
            <div className="px-5 pt-4 pb-3 border-b border-tv-border flex items-baseline justify-between">
              <div>
                <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">Remediation Timeline</p>
                <p className="text-[11px] text-tv-text-muted mt-0.5">
                  {findingItems.length} findings · click a lane to filter by priority
                </p>
              </div>
              <button onClick={() => scrollTo('recommendations')} className="font-mono text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors">
                View recommendations →
              </button>
            </div>
            <div className="px-4 pt-4 pb-4">
              <RemediationTimeline
                items={findingItems}
                onLaneClick={(priority) => {
                  dispatch({ type: 'SET_FINDING_FILTERS', filters: { priority: [priority] } })
                  scrollTo('findings')
                }}
              />
            </div>
          </div>

          {/* ── Domain Risk Register — arc gauge cards ─────────────────── */}
          <div>
            <div className="flex items-baseline justify-between mb-2.5">
              <div>
                <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">Domain Risk Register</p>
                <p className="text-[11px] text-tv-text-muted mt-0.5">8 platform domains · score /10 = risk-adjusted maturity</p>
              </div>
              <button onClick={() => scrollTo('findings')} className="font-mono text-[10px] text-tv-text-muted hover:text-tv-text-secondary transition-colors">
                Filter by domain →
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {domains.map((domain) => {
                const sev   = domain.severity as Severity
                const color = SEV_COLORS[domain.severity] ?? '#6b7280'
                const bL    = SEV_BORDER_L[domain.severity] ?? 'border-l-transparent'
                const pct   = domain.score / domain.scoreMax
                return (
                  <div
                    key={domain.id}
                    onClick={() => { dispatch({ type: 'DRILL_FINDINGS', filters: {} }); scrollTo('findings') }}
                    className={cn(
                      'border border-tv-border border-l-[2px] bg-tv-bg-panel',
                      'cursor-pointer hover:bg-tv-bg-hover transition-colors',
                      'flex flex-col items-center pt-3 px-2 pb-2.5',
                      bL
                    )}
                  >
                    <div className="w-[76px]">
                      <ArcGauge pct={pct} color={color} label={String(domain.score)} />
                    </div>
                    <p className="text-center text-[10px] font-medium text-tv-text-primary leading-tight mt-1 line-clamp-2 px-1">
                      {domain.name}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1.5 flex-wrap justify-center">
                      <SeverityBadge severity={sev} size="sm" />
                      <span className={cn('font-mono text-[12px] font-bold', trendColor(domain.trend))}>
                        {trendArrow(domain.trend)}
                      </span>
                    </div>
                    <p className="text-[8.5px] text-tv-text-muted text-center mt-1 leading-snug line-clamp-1">
                      {domain.issuesSummary}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">

          {/* Severity donut */}
          <div className="border border-tv-border bg-tv-bg-panel px-5 py-4">
            <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-4">Risk Exposure Overview</p>
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0">
                <svg width="128" height="128" viewBox="0 0 128 128">
                  <circle r={DONUT_R} cx={DCX} cy={DCY} fill="none" stroke="var(--tv-bg-raised)" strokeWidth={13} />
                  {donutSegs.map(seg => (
                    <circle
                      key={seg.label}
                      r={DONUT_R} cx={DCX} cy={DCY} fill="none"
                      stroke={seg.color} strokeWidth={12}
                      strokeDasharray={`${seg.dash} ${CIRC - seg.dash}`}
                      strokeDashoffset={seg.offset}
                      transform={`rotate(-90 ${DCX} ${DCY})`}
                    />
                  ))}
                  <text x={DCX} y={DCY - 4} textAnchor="middle" fill="var(--tv-text-primary)" fontSize="18" fontWeight="700" fontFamily="ui-monospace,monospace">{counts.total}</text>
                  <text x={DCX} y={DCY + 12} textAnchor="middle" fill="var(--tv-text-muted)" fontSize="8" fontFamily="ui-monospace,monospace">FINDINGS</text>
                </svg>
              </div>
              <div className="flex flex-col gap-2 min-w-0">
                {donutSegs.map(seg => (
                  <div key={seg.label} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: seg.color }} />
                      <span className="text-[10px] text-tv-text-muted">{seg.label}</span>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-tv-text-primary">{seg.val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Business Exposure */}
          <div className="border border-tv-border bg-tv-bg-panel">
            <div className="px-4 pt-3 pb-1 border-b border-tv-border">
              <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">Business Exposure</p>
            </div>
            <div className="divide-y divide-tv-border">
              {[
                { label: 'Revenue at Risk', value: overview.revenueImpact,                                                 hot: false },
                { label: 'Downtime Cost',   value: overview.downtimeCost,                                                  hot: true  },
                { label: 'PII Records',     value: '2M+ customer records',                                                 hot: false },
                { label: 'Compliance',      value: overview.complianceRequirements?.join(' · ') ?? 'SOC 2 · NIST · HIPAA', hot: false },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <span className="text-[10px] text-tv-text-muted flex-shrink-0">{row.label}</span>
                  <span className={cn('font-mono text-[10px] font-bold text-right', row.hot ? 'text-[#ef4444]' : 'text-tv-text-primary')}>
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Platform Context */}
          <div className="border border-tv-border bg-tv-bg-panel">
            <div className="px-4 pt-3 pb-1 border-b border-tv-border">
              <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">Platform Context</p>
            </div>
            <div className="divide-y divide-tv-border">
              {[
                { k: 'Platform',    v: overview.project },
                { k: 'Type',        v: overview.applicationType },
                { k: 'AI Agents',   v: overview.agentsDeployed },
                { k: 'Criticality', v: overview.businessCriticality ?? 'Critical · Production' },
                { k: 'Period',      v: overview.assessmentDate },
              ].map(row => (
                <div key={row.k} className="flex items-center justify-between gap-2 px-4 py-2">
                  <span className="text-[10px] text-tv-text-muted flex-shrink-0">{row.k}</span>
                  <span className="text-[10px] text-tv-text-secondary text-right">{row.v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* P0 Immediate Action */}
          <div className="border border-tv-border border-l-[2px] border-l-[#dc2626] bg-tv-bg-panel px-4 py-4">
            <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-2">Immediate Action Required</p>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="font-mono text-[28px] font-bold text-[#ef4444] leading-none">{counts.p0}</span>
              <span className="text-[11px] text-tv-text-secondary">findings · 0–30 day window</span>
            </div>
            <button
              onClick={() => { dispatch({ type: 'SET_FINDING_FILTERS', filters: { priority: ['P0'] } }); scrollTo('findings') }}
              className="font-mono text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors"
            >View P0 findings →</button>
          </div>
        </div>
      </div>
    </section>
  )
}
