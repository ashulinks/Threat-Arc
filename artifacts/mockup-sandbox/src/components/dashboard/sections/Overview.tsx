import { REPORT } from '../../../lib/data'
import { getSeverityTokens } from '../../../lib/severity'
import { useDispatch } from '../../../store/DashboardStore'
import { SeverityBadge, PriorityBadge, SectionHeading, ProgressBar } from '../Primitives'
import { cn } from '../../../lib/utils'

export function OverviewSection() {
  const dispatch = useDispatch()
  const { overview, kpis, domainScorecards, riskStory } = REPORT

  return (
    <section id="section-overview" className="mb-10">
      {/* Alert Banner */}
      <div className="mb-5 bg-gradient-to-r from-[#1a0608]/80 to-transparent border border-[#7f1d1d] border-l-[4px] border-l-[#dc2626] rounded-[0px_6px_6px_0px] px-5 py-3 flex items-center gap-3">
        <span className="text-[#ef4444] text-[16px] flex-shrink-0 animate-pulse">⚠</span>
        <div>
          <p className="text-[13px] font-bold text-[#ef4444]">{overview.alertBanner.title}</p>
          <p className="text-[11px] text-tv-text-secondary mt-0.5">{overview.alertBanner.description}</p>
        </div>
        <div className="ml-auto flex-shrink-0">
          <SeverityBadge severity="CRITICAL" />
        </div>
      </div>

      <SectionHeading number={1} title="Overview & Risk Scorecard" subtitle="Executive risk posture — AIOP platform assessment Feb–Mar 2026" />

      {/* KPI Strip */}
      <div className="bg-tv-bg-panel border border-tv-border rounded-md mb-5 overflow-hidden">
        <div className="grid grid-cols-3 lg:grid-cols-6 divide-x divide-tv-border">
          {kpis.filter(k => ['totalFindings', 'critical', 'high', 'p0Items', 'agentsDeployed', 'piiRecords'].includes(k.key)).map((kpi) => {
            const isCrit = kpi.key === 'critical'
            const isHigh = kpi.key === 'high'
            return (
              <div
                key={kpi.key}
                className="px-5 py-4 hover:bg-tv-bg-raised transition-colors"
              >
                <p className={cn('font-bold leading-none mb-1 text-[24px]', isCrit ? 'text-[#ef4444]' : isHigh ? 'text-[#f97316]' : 'text-tv-text-primary')}>
                  {kpi.displayedValue ?? kpi.value}
                </p>
                <p className="font-mono text-[9px] text-tv-text-muted uppercase tracking-widest">{kpi.label}</p>
              </div>
            )
          })}
        </div>
      </div>

      {/* 2-col layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">
        {/* Domain Scorecards */}
        <div className="bg-tv-bg-panel border border-tv-border rounded-md overflow-hidden">
          <div className="px-4 py-2.5 bg-tv-bg-raised border-b border-tv-border flex items-center justify-between">
            <span className="font-mono text-[9px] text-tv-text-muted uppercase tracking-widest">Domain Risk Scorecards</span>
            <span className="font-mono text-[9px] text-tv-text-muted">Likelihood × Impact = Risk Score</span>
          </div>
          <div className="divide-y divide-tv-border">
            {domainScorecards.map((domain) => {
              const t = getSeverityTokens(domain.severity)
              const pct = Math.round((domain.score / domain.scoreMax) * 100)
              return (
                <div
                  key={domain.id}
                  onClick={() => dispatch({ type: 'DRILL_FINDINGS', filters: {} })}
                  className="flex items-center gap-4 px-4 py-3 hover:bg-tv-bg-hover transition-colors cursor-pointer group border-l-[3px] border-l-transparent hover:border-l-[#2563eb]"
                  title={`Click to view findings related to ${domain.name}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[12px] font-medium text-tv-text-primary truncate">{domain.name}</span>
                      <SeverityBadge severity={domain.severity} size="sm" />
                    </div>
                    <p className="text-[10px] text-tv-text-muted truncate">{domain.issuesSummary}</p>
                    <ProgressBar value={domain.score} max={domain.scoreMax} severity={domain.severity} height={4} className="mt-1.5 max-w-[160px]" />
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="text-right">
                      <span className={cn('font-mono font-bold text-[18px]', t.textBright)}>{domain.score}</span>
                      <span className="font-mono text-[9px] text-tv-text-muted">/{domain.scoreMax}</span>
                    </div>
                    <div className={cn('w-8 h-8 rounded-[3px] flex items-center justify-center font-bold text-[13px] border', t.bgCard, t.border, t.textBright)}>
                      {domain.grade}
                    </div>
                    <span className={cn('text-[12px]', pct <= 40 ? 'text-[#ef4444]' : pct <= 60 ? 'text-[#f97316]' : 'text-[#22c55e]')}>
                      {domain.trend === 'worsening' ? '↓' : domain.trend === 'stable' ? '→' : '↑'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="px-4 py-2 bg-tv-bg-raised border-t border-tv-border">
            <p className="text-[10px] text-tv-text-muted">Click any domain row to drill into its findings →</p>
          </div>
        </div>

        {/* Right stack */}
        <div className="space-y-4">
          {/* Assessment Context */}
          <div className="bg-tv-bg-panel border border-tv-border rounded-md p-4">
            <p className="font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-3">Assessment Context</p>
            <div className="space-y-2">
              {[
                { k: 'Platform', v: overview.project },
                { k: 'Type', v: overview.applicationType },
                { k: 'Agents', v: overview.agentsDeployed },
                { k: 'Revenue', v: overview.revenueImpact },
                { k: 'Downtime Cost', v: overview.downtimeCost },
                { k: 'Period', v: overview.assessmentDate },
              ].map(row => (
                <div key={row.k} className="flex items-start justify-between gap-2">
                  <span className="text-[10px] text-tv-text-muted uppercase tracking-wide flex-shrink-0">{row.k}</span>
                  <span className="text-[11px] text-tv-text-primary text-right font-medium">{row.v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Risk Scenario */}
          <div className="bg-tv-bg-panel border border-[#7c2d12] border-l-[3px] border-l-[#ea580c] rounded-[0_6px_6px_0] p-4">
            <p className="font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-2">Top Risk Scenario</p>
            <p className="text-[12px] font-semibold text-[#f97316] leading-snug mb-2">{riskStory.topRisk}</p>
            <p className="text-[11px] text-tv-text-secondary leading-relaxed">{riskStory.headline}</p>
            <button
              onClick={() => {
                const el = document.getElementById('section-attack-path')
                el?.scrollIntoView({ behavior: 'smooth' })
              }}
              className="mt-3 text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors font-medium"
            >
              View Attack Path →
            </button>
          </div>

          {/* Key Metrics */}
          <div className="bg-tv-bg-panel border border-tv-border rounded-md p-4">
            <p className="font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-3">Key Risk Metrics</p>
            <div className="space-y-2.5">
              {Object.entries(riskStory.keyMetrics).map(([k, v]) => {
                const label = k.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())
                return (
                <div key={k} className="flex flex-col gap-0.5">
                  <span className="text-[9px] text-tv-text-muted uppercase tracking-wider">{label}</span>
                  <span className="font-mono text-[11px] text-tv-text-primary font-semibold leading-snug">{String(v)}</span>
                </div>
              )})}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
