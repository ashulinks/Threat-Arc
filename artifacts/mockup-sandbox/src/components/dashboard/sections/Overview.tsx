import { useMemo } from 'react'
import { REPORT } from '../../../lib/data'
import { getSeverityTokens } from '../../../lib/severity'
import { useDispatch } from '../../../store/DashboardStore'
import { SeverityBadge, SectionHeading, ProgressBar } from '../Primitives'
import { cn } from '../../../lib/utils'

export function OverviewSection() {
  const dispatch = useDispatch()
  const { overview, riskStory, domainScorecards } = REPORT

  // Compute from findings array for full transparency
  const counts = useMemo(() => ({
    critical: REPORT.findings.filter(f => f.severity === 'CRITICAL').length,
    high:     REPORT.findings.filter(f => f.severity === 'HIGH').length,
    medium:   REPORT.findings.filter(f => f.severity === 'MEDIUM').length,
    low:      REPORT.findings.filter(f => f.severity === 'LOW').length,
    p0:       REPORT.findings.filter(f => f.priority === 'P0').length,
    total:    REPORT.findings.length,
  }), [])

  function scrollTo(id: string) {
    document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: 'smooth' })
  }

  const sevBorderL: Record<string, string> = {
    CRITICAL: 'border-l-[#dc2626]',
    HIGH:     'border-l-[#ea580c]',
    MEDIUM:   'border-l-[#d97706]',
    LOW:      'border-l-[#16a34a]',
    OK:       'border-l-[#16a34a]',
  }

  // Trend field values are literal arrow characters: "↓ CRITICAL", "↓", "→", "↑"
  const trendColor = (trend: string) =>
    trend.startsWith('↓') ? 'text-[#ef4444]' :
    trend.startsWith('→') ? 'text-tv-text-muted' : 'text-[#22c55e]'

  const trendArrow = (trend: string) =>
    trend.startsWith('↓') ? '↓' :
    trend.startsWith('→') ? '→' : '↑'

  return (
    <section id="section-overview" className="mb-10">

      {/* ── Operational Status Strip ─────────────────────────────── */}
      <div className="mb-6 flex items-center gap-0 border border-tv-border border-l-[3px] border-l-[#dc2626] bg-tv-bg-raised overflow-hidden">
        {/* Severity block */}
        <div className="flex items-center gap-2.5 px-4 py-2.5 border-r border-tv-border flex-shrink-0">
          <div className="w-1.5 h-4 bg-[#dc2626] flex-shrink-0" />
          <span className="font-mono text-[10px] font-bold text-[#ef4444] tracking-widest uppercase whitespace-nowrap">
            Critical Risk Posture
          </span>
        </div>
        {/* Descriptor */}
        <p className="text-[11px] text-tv-text-secondary px-4 py-2.5 flex-1 hidden md:block leading-snug">
          {overview.alertBanner.description}
        </p>
        {/* Finding counts */}
        <div className="flex items-center gap-0 ml-auto flex-shrink-0 border-l border-tv-border divide-x divide-tv-border">
          <div className="px-4 py-2.5 flex items-center gap-1.5">
            <span className="font-mono text-[11px] font-bold text-[#ef4444]">{counts.critical}</span>
            <span className="font-mono text-[9px] text-tv-text-muted uppercase">Critical</span>
          </div>
          <div className="px-4 py-2.5 flex items-center gap-1.5">
            <span className="font-mono text-[11px] font-bold text-[#f97316]">{counts.high}</span>
            <span className="font-mono text-[9px] text-tv-text-muted uppercase">High</span>
          </div>
          <div className="px-4 py-2.5 flex items-center gap-1.5">
            <span className="font-mono text-[11px] font-bold text-tv-text-secondary">{counts.medium}</span>
            <span className="font-mono text-[9px] text-tv-text-muted uppercase">Medium</span>
          </div>
          <div className="px-4 py-2.5 flex items-center gap-1.5 hidden lg:flex">
            <span className="font-mono text-[11px] font-bold text-[#ef4444]">{counts.p0}</span>
            <span className="font-mono text-[9px] text-tv-text-muted uppercase">P0 Items</span>
          </div>
        </div>
      </div>

      {/* ── Section Heading ────────────────────────────────────────── */}
      <SectionHeading
        number={1}
        title="Threat Brief"
        subtitle={`Executive risk posture — ${overview.project}  ·  ${overview.assessmentDate}`}
        severity="CRITICAL"
      />

      {/* ── Risk Narrative + Exposure Register ────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 mb-6">

        {/* Left: Risk Narrative (primary content) */}
        <div>
          <div className="border-l-[3px] border-l-[#ea580c] pl-4 mb-5">
            <p className="font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-2">Top Risk Scenario</p>
            <h3 className="text-[15px] font-bold text-[#f97316] leading-snug mb-3">
              {riskStory.topRisk}
            </h3>
            <p className="text-[12px] text-tv-text-secondary leading-relaxed">
              {riskStory.headline}
            </p>
          </div>

          {/* Key metrics grid — from riskStory.keyMetrics */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-0 border border-tv-border">
            {Object.entries(riskStory.keyMetrics).map(([key, val], i) => {
              const label = key
                .replace(/([A-Z])/g, ' $1')
                .replace(/^./, s => s.toUpperCase())
                .trim()
              const isFinancial = key.toLowerCase().includes('financial') || key.toLowerCase().includes('exposure')
              return (
                <div
                  key={key}
                  className={cn(
                    'px-4 py-3 border-tv-border',
                    i % 3 !== 2 && 'border-r',
                    i < 3 && 'border-b',
                  )}
                >
                  <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">{label}</p>
                  <p className={cn(
                    'font-mono text-[12px] font-bold leading-snug',
                    isFinancial ? 'text-[#ef4444]' : 'text-tv-text-primary'
                  )}>
                    {val}
                  </p>
                </div>
              )
            })}
          </div>

          <div className="mt-3 flex items-center gap-4">
            <button
              onClick={() => scrollTo('attack-path')}
              className="font-mono text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors"
            >
              View Attack Path →
            </button>
            <button
              onClick={() => scrollTo('findings')}
              className="font-mono text-[10px] text-tv-text-muted hover:text-tv-text-secondary transition-colors"
            >
              All {counts.total} Findings →
            </button>
          </div>
        </div>

        {/* Right: Exposure Register */}
        <div className="border border-tv-border bg-tv-bg-panel">
          {/* Business exposure */}
          <div className="px-4 pt-3 pb-3 border-b border-tv-border">
            <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-3">Business Exposure</p>
            <div className="space-y-3">
              {[
                { label: 'Revenue at Risk',   value: overview.revenueImpact,  hot: false },
                { label: 'Downtime Cost',     value: overview.downtimeCost,   hot: true  },
                { label: 'PII Records',       value: '2M+ customer records',  hot: false },
                { label: 'Compliance Scope',  value: overview.complianceRequirements?.join(' · ') ?? 'SOC 2 · NIST · HIPAA', hot: false },
              ].map(row => (
                <div key={row.label} className="flex items-start justify-between gap-2">
                  <span className="text-[10px] text-tv-text-muted flex-shrink-0">{row.label}</span>
                  <span className={cn(
                    'font-mono text-[11px] font-bold text-right',
                    row.hot ? 'text-[#ef4444]' : 'text-tv-text-primary'
                  )}>
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Platform context */}
          <div className="px-4 pt-3 pb-3 border-b border-tv-border">
            <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-3">Platform Context</p>
            <div className="space-y-2">
              {[
                { k: 'Platform',     v: overview.project },
                { k: 'Type',         v: overview.applicationType },
                { k: 'Agents',       v: overview.agentsDeployed },
                { k: 'Criticality',  v: overview.businessCriticality ?? 'Critical · Production' },
                { k: 'Period',       v: overview.assessmentDate },
              ].map(row => (
                <div key={row.k} className="flex items-start justify-between gap-2">
                  <span className="text-[10px] text-tv-text-muted flex-shrink-0">{row.k}</span>
                  <span className="text-[10px] text-tv-text-secondary text-right">{row.v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* P0 Action indicator */}
          <div className="px-4 py-3">
            <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-2">Immediate Action Required</p>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-[22px] font-bold text-[#ef4444] leading-none">{counts.p0}</span>
              <span className="text-[11px] text-tv-text-secondary">findings · 0–30 day window</span>
            </div>
            <button
              onClick={() => {
                dispatch({ type: 'SET_FINDING_FILTERS', filters: { priority: ['P0'] } })
                scrollTo('findings')
              }}
              className="mt-2 font-mono text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors"
            >
              View P0 findings →
            </button>
          </div>
        </div>
      </div>

      {/* ── Domain Risk Assessment ─────────────────────────────────── */}
      <div className="border border-tv-border">
        {/* Table header */}
        <div className="grid grid-cols-[1fr_100px_64px_60px] items-center px-4 py-2 bg-tv-bg-raised border-b border-tv-border">
          <span className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">Domain</span>
          <span className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">Issues</span>
          <span className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest text-right">Score</span>
          <span className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest text-center">Trend</span>
        </div>

        {/* Domain rows */}
        {domainScorecards.map((domain) => {
          const t = getSeverityTokens(domain.severity)
          const bL = sevBorderL[domain.severity] ?? 'border-l-transparent'
          return (
            <div
              key={domain.id}
              onClick={() => {
                dispatch({ type: 'DRILL_FINDINGS', filters: {} })
                scrollTo('findings')
              }}
              className={cn(
                'grid grid-cols-[1fr_100px_64px_60px] items-center px-4 py-2.5 border-b border-tv-border last:border-b-0',
                'border-l-[2px] cursor-pointer hover:bg-tv-bg-hover transition-colors group',
                bL
              )}
            >
              {/* Domain name + severity */}
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-[12px] font-medium text-tv-text-primary truncate group-hover:text-tv-text-primary">
                    {domain.name}
                  </span>
                  <SeverityBadge severity={domain.severity} size="sm" />
                </div>
                <ProgressBar
                  value={domain.score}
                  max={domain.scoreMax}
                  severity={domain.severity}
                  height={2}
                  className="max-w-[120px]"
                />
              </div>

              {/* Issues summary */}
              <p className="text-[10px] text-tv-text-muted leading-tight pr-2 truncate">{domain.issuesSummary}</p>

              {/* Score */}
              <div className="text-right">
                <span className={cn('font-mono font-bold text-[14px]', t.textBright)}>
                  {domain.score}
                </span>
                <span className="font-mono text-[9px] text-tv-text-subtle">/{domain.scoreMax}</span>
              </div>

              {/* Trend */}
              <div className="text-center">
                <span className={cn('font-mono font-bold text-[14px]', trendColor(domain.trend))}>
                  {trendArrow(domain.trend)}
                </span>
              </div>
            </div>
          )
        })}

        {/* Footer */}
        <div className="px-4 py-2 bg-tv-bg-raised border-t border-tv-border">
          <p className="text-[10px] text-tv-text-muted">
            Click any domain to filter findings by domain · Score = Likelihood × Impact (max 10)
          </p>
        </div>
      </div>
    </section>
  )
}
