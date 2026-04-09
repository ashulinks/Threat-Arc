import { REPORT, getKPIValue } from '../../../lib/data'
import { getSeverityTokens } from '../../../lib/severity'
import { useDispatch } from '../../../store/DashboardStore'
import { SeverityBadge, SectionHeading } from '../Primitives'
import { cn } from '../../../lib/utils'
import type { Severity } from '../../../types'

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

export function OverviewSection() {
  const dispatch = useDispatch()
  const { overview, riskStory, domainScorecards } = REPORT

  const counts = {
    critical: Number(getKPIValue('critical') ?? 8),
    high:     Number(getKPIValue('high')     ?? 13),
    medium:   Number(getKPIValue('medium')   ?? 11),
    p0:       Number(getKPIValue('p0Items')  ?? 8),
    total:    Number(getKPIValue('totalFindings') ?? 35),
  }
  const low = counts.total - counts.critical - counts.high - counts.medium

  function scrollTo(id: string) {
    document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: 'smooth' })
  }

  // Donut chart — SVG segments, rotate -90 so it starts at 12 o'clock
  const DONUT_R = 48
  const CX = 64
  const CY = 64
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
      const GAP = 3
      const dash = Math.max(0, len - GAP)
      const offset = CIRC - cum
      cum += len
      return { ...s, dash, offset }
    })
  })()

  // Severity bar data
  const sevBar = [
    { label: 'Critical', val: counts.critical, pct: counts.critical / counts.total, color: '#dc2626' },
    { label: 'High',     val: counts.high,     pct: counts.high / counts.total,     color: '#ea580c' },
    { label: 'Medium',   val: counts.medium,   pct: counts.medium / counts.total,   color: '#d97706' },
    { label: 'Low',      val: low,             pct: low / counts.total,             color: '#16a34a' },
  ]

  const domains = (domainScorecards as { domains?: unknown[] }).domains
    ?? (domainScorecards as unknown[])

  return (
    <section id="section-overview" className="mb-10">

      {/* ── Posture Banner ─────────────────────────────────────── */}
      <div className="mb-5 flex items-center border border-tv-border border-l-[3px] border-l-[#dc2626] bg-tv-bg-raised overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-2.5 border-r border-tv-border flex-shrink-0">
          <div className="w-1.5 h-4 bg-[#dc2626]" />
          <span className="font-mono text-[10px] font-bold text-[#ef4444] tracking-widest uppercase">
            Critical Risk Posture
          </span>
        </div>
        <p className="text-[11px] text-tv-text-secondary px-4 py-2.5 flex-1 hidden md:block leading-snug">
          {overview.alertBanner.description}
        </p>
        <div className="flex items-center ml-auto border-l border-tv-border divide-x divide-tv-border flex-shrink-0">
          {[
            { label: 'Critical', val: counts.critical, color: 'text-[#ef4444]' },
            { label: 'High',     val: counts.high,     color: 'text-[#f97316]' },
            { label: 'Medium',   val: counts.medium,   color: 'text-tv-text-secondary' },
            { label: 'P0',       val: counts.p0,       color: 'text-[#ef4444]' },
          ].map(item => (
            <div key={item.label} className="px-4 py-2.5 flex items-center gap-1.5">
              <span className={cn('font-mono text-[11px] font-bold', item.color)}>{item.val}</span>
              <span className="font-mono text-[9px] text-tv-text-muted uppercase hidden lg:inline">{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Section Heading ─────────────────────────────────────── */}
      <SectionHeading
        number={1}
        title="Executive Risk Brief"
        subtitle={`${overview.project}  ·  ${overview.assessmentDate}`}
        severity="CRITICAL"
      />

      {/* ── Four KPI Cards ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">

        {/* Critical findings */}
        <div className="bg-tv-bg-panel border border-tv-border border-t-[2px] border-t-[#dc2626] px-5 py-4">
          <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">Critical Findings</p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono font-bold text-[32px] leading-none text-[#dc2626]">{counts.critical}</span>
            <span className="font-mono text-[10px] text-tv-text-muted">/ {counts.total}</span>
          </div>
          <p className="text-[10px] text-tv-text-muted mt-1.5">Require immediate action · 0–30 days</p>
        </div>

        {/* High findings */}
        <div className="bg-tv-bg-panel border border-tv-border border-t-[2px] border-t-[#ea580c] px-5 py-4">
          <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">High Findings</p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono font-bold text-[32px] leading-none text-[#ea580c]">{counts.high}</span>
            <span className="font-mono text-[10px] text-tv-text-muted">/ {counts.total}</span>
          </div>
          <p className="text-[10px] text-tv-text-muted mt-1.5">Escalating exposure window</p>
        </div>

        {/* Financial exposure */}
        <div className="bg-tv-bg-panel border border-tv-border border-t-[2px] border-t-[#dc2626] px-5 py-4">
          <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">Downtime Exposure</p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono font-bold text-[24px] leading-none text-[#dc2626]">{overview.downtimeCost}</span>
          </div>
          <p className="text-[10px] text-tv-text-muted mt-1.5">{overview.revenueImpact} revenue at risk</p>
        </div>

        {/* P0 window */}
        <div className="bg-tv-bg-panel border border-tv-border border-t-[2px] border-t-[#dc2626] px-5 py-4">
          <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">P0 Action Window</p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono font-bold text-[32px] leading-none text-[#dc2626]">{counts.p0}</span>
            <span className="font-mono text-[10px] text-tv-text-muted">items</span>
          </div>
          <button
            onClick={() => {
              dispatch({ type: 'SET_FINDING_FILTERS', filters: { priority: ['P0'] } })
              scrollTo('findings')
            }}
            className="mt-1.5 font-mono text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors"
          >
            View P0 findings →
          </button>
        </div>
      </div>

      {/* ── Main Body: 2-column ─────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_252px] gap-6">

        {/* ── Left Column ─────────────────────────────────────────── */}
        <div className="space-y-6">

          {/* Top Risk Scenario */}
          <div className="border border-tv-border border-l-[3px] border-l-[#ea580c] bg-tv-bg-panel">
            <div className="px-5 pt-4 pb-3 border-b border-tv-border">
              <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-2">Top Risk Scenario</p>
              <h3 className="text-[14px] font-bold text-[#f97316] leading-snug">
                {riskStory.topRisk}
              </h3>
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
              <button onClick={() => scrollTo('attack-path')} className="font-mono text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors">
                View Attack Path →
              </button>
              <button onClick={() => scrollTo('findings')} className="font-mono text-[10px] text-tv-text-muted hover:text-tv-text-secondary transition-colors">
                All {counts.total} Findings →
              </button>
            </div>
          </div>

          {/* Severity Distribution Bar */}
          <div className="border border-tv-border bg-tv-bg-panel px-5 py-4">
            <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-3">Finding Severity Distribution — {counts.total} total</p>
            {/* Segmented bar */}
            <div className="flex h-[14px] w-full rounded-[2px] overflow-hidden mb-3">
              {sevBar.map(seg => (
                <div
                  key={seg.label}
                  style={{ width: `${seg.pct * 100}%`, backgroundColor: seg.color }}
                  title={`${seg.label}: ${seg.val}`}
                />
              ))}
            </div>
            {/* Legend */}
            <div className="flex flex-wrap gap-x-5 gap-y-1.5">
              {sevBar.map(seg => (
                <div key={seg.label} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-[1px] flex-shrink-0" style={{ backgroundColor: seg.color }} />
                  <span className="font-mono text-[10px] text-tv-text-secondary">
                    {seg.label}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-tv-text-primary">{seg.val}</span>
                  <span className="font-mono text-[9px] text-tv-text-muted">({Math.round(seg.pct * 100)}%)</span>
                </div>
              ))}
            </div>
          </div>

          {/* Domain Risk Assessment */}
          <div className="border border-tv-border">
            <div className="grid grid-cols-[1fr_64px_52px] items-center px-4 py-2 bg-tv-bg-raised border-b border-tv-border">
              <span className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">Domain</span>
              <span className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest text-right">Score</span>
              <span className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest text-center">Trend</span>
            </div>

            {(domains as Array<{
              id: string; name: string; score: number; scoreMax: number;
              severity: string; issuesSummary: string; trend: string;
            }>).map((domain) => {
              const sev = domain.severity as Severity
              const t = getSeverityTokens(sev)
              const bL = SEV_BORDER_L[domain.severity] ?? 'border-l-transparent'
              const barPct = (domain.score / domain.scoreMax) * 100
              const barColor = SEV_COLORS[domain.severity] ?? '#6b7280'
              return (
                <div
                  key={domain.id}
                  onClick={() => {
                    dispatch({ type: 'DRILL_FINDINGS', filters: {} })
                    scrollTo('findings')
                  }}
                  className={cn(
                    'grid grid-cols-[1fr_64px_52px] items-center px-4 py-3',
                    'border-b border-tv-border last:border-b-0',
                    'border-l-[2px] cursor-pointer hover:bg-tv-bg-hover transition-colors group',
                    bL
                  )}
                >
                  {/* Name + bar + issues */}
                  <div className="min-w-0 pr-4">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-[12px] font-medium text-tv-text-primary truncate">
                        {domain.name}
                      </span>
                      <SeverityBadge severity={sev} size="sm" />
                    </div>
                    {/* Progress bar — prominent */}
                    <div className="h-[5px] w-full max-w-[260px] bg-tv-bg-raised rounded-[1px] overflow-hidden">
                      <div
                        className="h-full rounded-[1px] transition-all"
                        style={{ width: `${barPct}%`, backgroundColor: barColor }}
                      />
                    </div>
                    <p className="text-[9px] text-tv-text-muted mt-1">{domain.issuesSummary}</p>
                  </div>

                  {/* Score */}
                  <div className="text-right">
                    <span className={cn('font-mono font-bold text-[15px]', t.textBright)}>
                      {domain.score}
                    </span>
                    <span className="font-mono text-[9px] text-tv-text-subtle">/{domain.scoreMax}</span>
                  </div>

                  {/* Trend */}
                  <div className="text-center">
                    <span className={cn('font-mono font-bold text-[16px]', trendColor(domain.trend))}>
                      {trendArrow(domain.trend)}
                    </span>
                  </div>
                </div>
              )
            })}

            <div className="px-4 py-2 bg-tv-bg-raised border-t border-tv-border">
              <p className="text-[9px] text-tv-text-muted">Click domain → filter findings · Score /10 = risk-adjusted maturity</p>
            </div>
          </div>
        </div>

        {/* ── Right Sidebar ─────────────────────────────────────────── */}
        <div className="space-y-4">

          {/* Donut chart panel */}
          <div className="border border-tv-border bg-tv-bg-panel px-5 py-4">
            <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-4">Risk Exposure Overview</p>
            <div className="flex items-center gap-4">
              {/* SVG Donut */}
              <div className="flex-shrink-0">
                <svg width="128" height="128" viewBox="0 0 128 128">
                  {/* Background ring */}
                  <circle
                    r={DONUT_R} cx={CX} cy={CY}
                    fill="none"
                    stroke="var(--tv-bg-raised)"
                    strokeWidth={13}
                  />
                  {/* Segments */}
                  {donutSegs.map(seg => (
                    <circle
                      key={seg.label}
                      r={DONUT_R} cx={CX} cy={CY}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={12}
                      strokeDasharray={`${seg.dash} ${CIRC - seg.dash}`}
                      strokeDashoffset={seg.offset}
                      transform={`rotate(-90 ${CX} ${CY})`}
                    />
                  ))}
                  {/* Center label */}
                  <text x={CX} y={CY - 4} textAnchor="middle" className="font-mono" fill="var(--tv-text-primary)" fontSize="18" fontWeight="700" fontFamily="ui-monospace,monospace">
                    {counts.total}
                  </text>
                  <text x={CX} y={CY + 12} textAnchor="middle" fill="var(--tv-text-muted)" fontSize="8" fontFamily="ui-monospace,monospace">
                    FINDINGS
                  </text>
                </svg>
              </div>
              {/* Legend */}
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
                { label: 'Revenue at Risk',  value: overview.revenueImpact,  hot: false },
                { label: 'Downtime Cost',    value: overview.downtimeCost,   hot: true  },
                { label: 'PII Records',      value: '2M+ customer records',  hot: false },
                { label: 'Compliance',       value: overview.complianceRequirements?.join(' · ') ?? 'SOC 2 · NIST · HIPAA', hot: false },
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
              onClick={() => {
                dispatch({ type: 'SET_FINDING_FILTERS', filters: { priority: ['P0'] } })
                scrollTo('findings')
              }}
              className="font-mono text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors"
            >
              View P0 findings →
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
