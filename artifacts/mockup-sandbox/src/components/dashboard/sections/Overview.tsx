import { useCallback } from 'react'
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

// ── Risk Scatter Chart — Likelihood × Impact bubble chart ───────────────────
// One bubble per unique (tactic, priority) group.
// X = avg likelihood, Y = avg impact, size = finding count, color = priority.
interface RiskBubble {
  tactic: string
  priority: 'P0' | 'P1' | 'P2'
  count: number
  avgL: number
  avgI: number
  scoreMax: number
}

const PRIORITY_COLOR: Record<string, string> = {
  P0: '#dc2626',
  P1: '#ea580c',
  P2: '#d97706',
}

// Deterministic jitter patterns for up to 8 items sharing the same coordinate
// Larger spread keeps bubbles readable when many tactics share the same L/I score
const JITTER: [number, number][][] = [
  [[0, 0]],
  [[-26, 0], [26, 0]],
  [[0, -26], [-22, 13], [22, 13]],
  [[-22, -18], [22, -18], [-22, 18], [22, 18]],
  [[0, -28], [27, -9], [17, 24], [-17, 24], [-27, -9]],
  [[0, -28], [25, -14], [25, 14], [0, 28], [-25, 14], [-25, -14]],
  [[0, -30], [26, -15], [26, 15], [0, 30], [-26, 15], [-26, -15], [0, 0]],
  [[0, -30], [26, -15], [26, 15], [0, 30], [-26, 15], [-26, -15], [-16, 0], [16, 0]],
]

const TACTIC_SHORT: Record<string, string> = {
  'Privilege Escalation':  'Priv. Esc.',
  'Initial Access':        'Initial Access',
  'Lateral Movement':      'Lateral Mvmt',
  'Exfiltration':          'Exfiltration',
  'Defense Evasion':       'Def. Evasion',
  'Agentic AI':            'Agentic AI',
  'Privacy Risk':          'Privacy Risk',
  'Impact':                'Impact',
  'Resource Development':  'Resource Dev',
  'Execution':             'Execution',
  'Collection':            'Collection',
  'Credential Access':     'Cred. Access',
  'Persistence':           'Persistence',
  'Model Risk':            'Model Risk',
  'Data Security':         'Data Security',
  'Discovery':             'Discovery',
  'Command & Control':     'C2',
}

function RiskScatterChart({ items, onBubbleClick }: {
  items: Array<{ tactic: string; likelihood: number; impact: number; score: number; priority: string }>
  onBubbleClick: (priority: 'P0' | 'P1' | 'P2') => void
}) {
  // Aggregate by tactic+priority → one bubble each
  const aggMap = new Map<string, RiskBubble>()
  items.forEach(f => {
    const key = `${f.priority}::${f.tactic}`
    if (!aggMap.has(key)) {
      aggMap.set(key, { tactic: f.tactic, priority: f.priority as 'P0'|'P1'|'P2', count: 0, avgL: 0, avgI: 0, scoreMax: 0 })
    }
    const b = aggMap.get(key)!
    b.count++
    b.avgL += f.likelihood
    b.avgI += f.impact
    b.scoreMax = Math.max(b.scoreMax, f.score)
  })
  const bubbles = Array.from(aggMap.values()).map(b => ({ ...b, avgL: b.avgL / b.count, avgI: b.avgI / b.count }))

  // Group bubbles that land at the same rounded coordinate → apply jitter
  const roundKey = (b: RiskBubble) => `${Math.round(b.avgL)},${Math.round(b.avgI)}`
  const coordGroups = new Map<string, RiskBubble[]>()
  bubbles.forEach(b => {
    const k = roundKey(b)
    if (!coordGroups.has(k)) coordGroups.set(k, [])
    coordGroups.get(k)!.push(b)
  })
  const jitterMap = new Map<RiskBubble, [number, number]>()
  coordGroups.forEach(group => {
    const pat = JITTER[Math.min(group.length - 1, JITTER.length - 1)]
    group.forEach((b, i) => jitterMap.set(b, pat[i] ?? [0, 0]))
  })

  // Chart geometry
  const CL = 72, CR = 540, CT = 12, CB = 220
  const STEP_X = (CR - CL) / 4   // per likelihood unit
  const STEP_Y = (CB - CT) / 4   // per impact unit
  const cx = (l: number) => CL + (l - 1) * STEP_X
  const cy = (i: number) => CB - (i - 1) * STEP_Y
  const bR  = (count: number) => 7 + count * 4  // count 1→11, 2→15, 3→19

  const VW = 590, VH = 295

  // Label placement: default right; flip left near right edge
  const labelAnchor = (bx: number, r: number) => bx + r + 42 > CR ? 'end' : 'start'
  const labelX      = (bx: number, r: number) => bx + r + 42 > CR ? bx - r - 4 : bx + r + 4

  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full" aria-label="Risk scatter chart: Likelihood vs Impact">
      {/* Grid lines */}
      {[1, 2, 3, 4, 5].map(v => (
        <g key={v}>
          <line x1={cx(v)} y1={CT} x2={cx(v)} y2={CB} stroke="var(--tv-border)" strokeWidth="0.8" />
          <line x1={CL} y1={cy(v)} x2={CR} y2={cy(v)} stroke="var(--tv-border)" strokeWidth="0.8" />
        </g>
      ))}

      {/* Quadrant reference lines (≥3 likelihood, ≥4 impact) */}
      <line x1={cx(3)} y1={CT} x2={cx(3)} y2={CB} stroke="var(--tv-border-med)" strokeWidth="1" strokeDasharray="4,3" opacity="0.7" />
      <line x1={CL} y1={cy(4)} x2={CR} y2={cy(4)} stroke="var(--tv-border-med)" strokeWidth="1" strokeDasharray="4,3" opacity="0.7" />

      {/* Quadrant corner labels */}
      <text x={CR - 5} y={CT + 11} textAnchor="end" fontSize="7" fontFamily="ui-monospace,monospace" fill="var(--tv-text-subtle)" opacity="0.6">DANGER ZONE ▲</text>
      <text x={CL + 5} y={CB - 8}  textAnchor="start" fontSize="7" fontFamily="ui-monospace,monospace" fill="var(--tv-text-subtle)" opacity="0.45">MONITOR ▼</text>

      {/* Chart border */}
      <rect x={CL} y={CT} width={CR - CL} height={CB - CT} fill="none" stroke="var(--tv-border)" strokeWidth="0.8" />

      {/* Bubbles — P0 always labeled; P1/P2 only labeled when count ≥ 2 */}
      {bubbles.map((b) => {
        const [jx, jy] = jitterMap.get(b) ?? [0, 0]
        const bx = cx(b.avgL) + jx
        const by = cy(b.avgI) + jy
        const r   = bR(b.count)
        const col = PRIORITY_COLOR[b.priority] ?? '#6b7280'
        const short = TACTIC_SHORT[b.tactic] ?? b.tactic

        // Label visibility: always show for P0 (critical), show for P1/P2 only if count ≥ 2
        const showLabel = b.priority === 'P0' || b.count >= 2
        const anchor = labelAnchor(bx, r)
        const lx = labelX(bx, r)

        return (
          <g
            key={`${b.priority}::${b.tactic}`}
            style={{ cursor: 'pointer' }}
            onClick={() => onBubbleClick(b.priority)}
          >
            {/* Glow ring */}
            <circle cx={bx} cy={by} r={r + 3} fill={col} opacity="0.1" />
            {/* Main bubble */}
            <circle cx={bx} cy={by} r={r} fill={col} opacity="0.15" />
            <circle cx={bx} cy={by} r={r} fill="none" stroke={col} strokeWidth={b.priority === 'P0' ? '2' : '1.5'} />
            {/* Count label inside large bubbles */}
            {r >= 14 && (
              <text x={bx} y={by + 4} textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="ui-monospace,monospace" fill={col}>{b.count}</text>
            )}
            {/* Tactic label beside bubble */}
            {showLabel && (
              <text
                x={lx} y={by + 4}
                textAnchor={anchor}
                fontSize="8.5"
                fontFamily="system-ui,sans-serif"
                fontWeight={b.priority === 'P0' ? '600' : '400'}
                fill={b.priority === 'P0' ? col : 'var(--tv-text-secondary)'}
              >{short}</text>
            )}
          </g>
        )
      })}

      {/* X axis labels */}
      {[1, 2, 3, 4, 5].map(v => (
        <text key={v} x={cx(v)} y={CB + 14} textAnchor="middle" fontSize="9" fontFamily="ui-monospace,monospace" fill="var(--tv-text-muted)">{v}</text>
      ))}
      {/* Y axis labels */}
      {[1, 2, 3, 4, 5].map(v => (
        <text key={v} x={CL - 8} y={cy(v) + 4} textAnchor="end" fontSize="9" fontFamily="ui-monospace,monospace" fill="var(--tv-text-muted)">{v}</text>
      ))}

      {/* Axis titles */}
      <text x={(CL + CR) / 2} y={CB + 28} textAnchor="middle" fontSize="8" fontFamily="ui-monospace,monospace" fill="var(--tv-text-muted)" letterSpacing="1">LIKELIHOOD →</text>
      <text x={16} y={(CT + CB) / 2} textAnchor="middle" fontSize="8" fontFamily="ui-monospace,monospace" fill="var(--tv-text-muted)" letterSpacing="1" transform={`rotate(-90, 16, ${(CT + CB) / 2})`}>↑ IMPACT</text>

      {/* Legend */}
      {[
        { label: 'P0 · Immediate (0–30d)',   color: '#dc2626' },
        { label: 'P1 · Short-term (30–90d)', color: '#ea580c' },
        { label: 'P2 · Strategic (90–180d)', color: '#d97706' },
      ].map((item, i) => (
        <g key={item.label} transform={`translate(${CL + i * 160}, ${VH - 12})`}>
          <circle cx={6} cy={0} r={6} fill={item.color} opacity="0.2" />
          <circle cx={6} cy={0} r={6} fill="none" stroke={item.color} strokeWidth="1.5" />
          <text x={16} y={4} fontSize="8.5" fontFamily="system-ui,sans-serif" fill="var(--tv-text-muted)">{item.label}</text>
        </g>
      ))}
    </svg>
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
<title>AIOP Executive Risk Brief</title>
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

  const domains = ((domainScorecards as { domains?: unknown[] }).domains
    ?? (domainScorecards as unknown[])) as Array<{
    id: string; name: string; score: number; scoreMax: number;
    severity: string; issuesSummary: string; trend: string;
  }>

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
          title="Executive Risk Brief"
          subtitle={`${overview.project}  ·  ${overview.assessmentDate}`}
          severity="CRITICAL"
        />
        <button
          onClick={exportOverview}
          className="no-print flex-shrink-0 ml-4 mt-0.5 flex items-center gap-2 px-4 py-2 bg-[#1d4ed8] hover:bg-[#1e40af] text-white transition-colors rounded-[2px] font-mono text-[10px] font-bold uppercase tracking-wider shadow-sm"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M6 1v7M3 5.5l3 3 3-3M1 9v1.5a.5.5 0 00.5.5h9a.5.5 0 00.5-.5V9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Export Executive Brief
        </button>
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

          {/* ── Remediation Timeline — Risk Scatter (Likelihood × Impact) ── */}
          <div className="border border-tv-border bg-tv-bg-panel">
            <div className="px-5 pt-4 pb-3 border-b border-tv-border flex items-baseline justify-between">
              <div>
                <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">Remediation Timeline · Risk Distribution</p>
                <p className="text-[11px] text-tv-text-muted mt-0.5">
                  {findingItems.length} findings by tactic — bubble size = finding count · click to filter by priority
                </p>
              </div>
              <button onClick={() => scrollTo('recommendations')} className="font-mono text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors">
                View recommendations →
              </button>
            </div>
            <div className="px-3 pt-3 pb-2">
              <RiskScatterChart
                items={findingItems}
                onBubbleClick={(priority) => {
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
