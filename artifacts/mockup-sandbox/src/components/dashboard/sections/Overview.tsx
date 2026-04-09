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

  // Remediation phases — vertical column chart
  const remediationPhases = [
    { label: 'P0' as Priority, count: counts.p0, window: '0–30 days',   color: '#dc2626', textColor: 'text-[#ef4444]', desc: 'Immediate'  },
    { label: 'P1' as Priority, count: counts.p1, window: '30–90 days',  color: '#ea580c', textColor: 'text-[#f97316]', desc: 'Short-term' },
    { label: 'P2' as Priority, count: counts.p2, window: '90–180 days', color: '#d97706', textColor: 'text-[#fbbf24]', desc: 'Strategic'  },
  ]
  const maxPhaseCount = Math.max(...remediationPhases.map(p => p.count))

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

          {/* ── Remediation Timeline — Vertical Column Chart ──────────────── */}
          <div className="border border-tv-border bg-tv-bg-panel">
            <div className="px-5 pt-4 pb-3 border-b border-tv-border flex items-baseline justify-between">
              <div>
                <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">Remediation Timeline</p>
                <p className="text-[11px] text-tv-text-muted mt-0.5">
                  {counts.p0 + counts.p1 + counts.p2} findings across three action windows — click to filter
                </p>
              </div>
              <button onClick={() => scrollTo('recommendations')} className="font-mono text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors">
                View recommendations →
              </button>
            </div>

            <div className="px-6 pt-5 pb-0">
              {/* Chart area — bars sit on a baseline grid */}
              <div className="relative flex items-end gap-0 border-b border-tv-border" style={{ height: 120 }}>
                {/* Horizontal grid lines */}
                {[0.25, 0.5, 0.75, 1].map(t => (
                  <div
                    key={t}
                    className="absolute left-0 right-0 border-t border-tv-border"
                    style={{ bottom: `${t * 100}%`, opacity: 0.5 }}
                  />
                ))}
                {/* Grid value labels */}
                {[{ t: 0.5, v: Math.round(maxPhaseCount * 0.5) }, { t: 1, v: maxPhaseCount }].map(({ t, v }) => (
                  <div
                    key={t}
                    className="absolute right-0 font-mono text-[8px] text-tv-text-subtle"
                    style={{ bottom: `calc(${t * 100}% - 1px)`, transform: 'translateY(-50%)' }}
                  >
                    {v}
                  </div>
                ))}

                {/* Bars */}
                <div className="flex-1 flex items-end justify-around pr-6 h-full">
                  {remediationPhases.map((phase) => {
                    const barH = (phase.count / maxPhaseCount) * 100
                    return (
                      <div
                        key={phase.label}
                        className="group flex flex-col items-center justify-end h-full cursor-pointer"
                        style={{ width: 72 }}
                        onClick={() => {
                          dispatch({ type: 'SET_FINDING_FILTERS', filters: { priority: [phase.label] } })
                          scrollTo('findings')
                        }}
                      >
                        {/* Count above bar */}
                        <span
                          className="font-mono font-bold text-[15px] mb-1.5 group-hover:opacity-80 transition-opacity"
                          style={{ color: phase.color }}
                        >
                          {phase.count}
                        </span>
                        {/* Bar */}
                        <div
                          className="w-10 rounded-t-[2px] group-hover:opacity-90 transition-opacity"
                          style={{
                            height: `${barH}%`,
                            minHeight: 6,
                            backgroundColor: phase.color,
                            opacity: 0.82,
                          }}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Labels below baseline */}
              <div className="flex items-start justify-around pr-6 pt-3 pb-5">
                {remediationPhases.map((phase) => (
                  <div key={phase.label} className="flex flex-col items-center" style={{ width: 72 }}>
                    <span className={cn('font-mono text-[12px] font-bold', phase.textColor)}>{phase.label}</span>
                    <span className="text-[10px] text-tv-text-secondary mt-0.5">{phase.desc}</span>
                    <span className="font-mono text-[8.5px] text-tv-text-muted mt-0.5">{phase.window}</span>
                  </div>
                ))}
              </div>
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
