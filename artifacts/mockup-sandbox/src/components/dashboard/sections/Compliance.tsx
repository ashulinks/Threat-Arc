import { REPORT } from '../../../lib/data'
import { useDashboard, useDispatch } from '../../../store/DashboardStore'
import { SectionHeading, FindingIdBadge, ComplianceStatusBadge, SeverityBadge } from '../Primitives'
import { cn } from '../../../lib/utils'

const TIMELINE_CLS: Record<string, string> = {
  '0–30 days':   'text-[#ef4444] bg-tv-sev-crit-bg border-[#7f1d1d]',
  '30–90 days':  'text-[#f97316] bg-tv-sev-high-bg border-[#7c2d12]',
  '90–180 days': 'text-[#f59e0b] bg-tv-sev-med-bg border-[#78350f]',
}

const CONTROL_STATUS_URGENCY: Record<string, string> = {
  'NOT STARTED':  'border-l-[#dc2626] bg-[rgba(127,29,29,0.06)]',
  'IN PROGRESS':  'border-l-[#f97316] bg-[rgba(124,45,18,0.04)]',
  'IMPLEMENTED':  'border-l-[#22c55e] bg-transparent',
  'GAPS':         'border-l-[#d97706] bg-[rgba(120,53,15,0.04)]',
  'PARTIAL':      'border-l-[#f59e0b] bg-transparent',
}

export function ComplianceSection() {
  const { actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const { compliancePosture, complianceControls, complianceGaps } = REPORT

  const criticalGaps    = complianceGaps.filter(g => g.severity === 'CRITICAL').length
  const highGaps        = complianceGaps.filter(g => g.severity === 'HIGH').length
  const atRiskFrameworks = compliancePosture.filter(f => f.status === 'GAPS' || f.status === 'AT RISK' || f.status === 'NOT STARTED').length
  const notStartedControls = complianceControls.filter(c => c.status === 'NOT STARTED').length

  function findingForGap(findingId: string) {
    return REPORT.findings.find(f => f.id === findingId)
  }

  return (
    <section id="section-compliance" className="mb-10">
      <SectionHeading
        number={10}
        title="Compliance Gap Mapping"
        subtitle="Indicative compliance posture — 6 frameworks · findings-traced gaps"
      />

      {/* Audit summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {[
          { value: complianceGaps.length, label: 'Total Gaps',        color: 'var(--tv-text-primary)', border: 'var(--tv-border)',  bg: 'var(--tv-bg-base)' },
          { value: criticalGaps,          label: 'Critical Gaps',    color: '#dc2626', border: '#fca5a5', bg: '#fef2f2' },
          { value: highGaps,              label: 'High Gaps',        color: '#c2410c', border: '#fdba74', bg: '#fff7ed' },
          { value: atRiskFrameworks,      label: 'AI Risk Frameworks', color: '#b45309', border: '#fcd34d', bg: '#fffbeb' },
        ].map(stat => (
          <div key={stat.label} className="border rounded-md px-4 py-3" style={{ background: stat.bg, borderColor: stat.border }}>
            <p className="font-mono font-bold text-[22px] leading-none mb-1" style={{ color: stat.color }}>{stat.value}</p>
            <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-5">
        {/* Framework posture */}
        <div className="bg-tv-bg-base border border-tv-border rounded-md overflow-hidden">
          <div className="px-4 py-2.5 bg-tv-bg-panel border-b border-tv-border flex items-center gap-2">
            <span className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">Framework Posture</span>
            <span className="font-mono text-[7px] text-[#0891b2] bg-tv-bg-base border border-[#164e63] rounded-[2px] px-1.5 py-0.5">indicative</span>
          </div>
          <div className="divide-y divide-tv-border">
            {compliancePosture.map((item) => {
              const gapsForFramework = complianceGaps.filter(g =>
                g.complianceRequirement.toLowerCase().includes(item.framework.split(' ')[0].toLowerCase()) ||
                (item.framework === 'SOC 2 Type II' && g.complianceRequirement.toLowerCase().includes('soc'))
              )
              const critCount = gapsForFramework.filter(g => g.severity === 'CRITICAL').length
              const highCount = gapsForFramework.filter(g => g.severity === 'HIGH').length
              const statusUrgency = item.status === 'GAPS' || item.status === 'AT RISK' || item.status === 'NOT STARTED'

              return (
                <div
                  key={item.framework}
                  className={cn(
                    'px-4 py-3 border-l-[3px]',
                    statusUrgency ? 'border-l-[#dc2626]' : item.completionPct < 60 ? 'border-l-[#d97706]' : 'border-l-tv-border'
                  )}
                >
                  <div className="flex items-start justify-between mb-1.5 gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[12px] font-semibold text-tv-text-primary">{item.framework}</span>
                        <ComplianceStatusBadge status={item.status} />
                      </div>
                      {item.statusDetail && (
                        <p className="text-[9px] text-tv-text-muted mt-0.5">Controls: {item.statusDetail}</p>
                      )}
                    </div>
                    {/* Gap counts */}
                    {(critCount > 0 || highCount > 0) && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {critCount > 0 && (
                          <button
                            onClick={() => {
                              const firstGap = gapsForFramework.find(g => g.severity === 'CRITICAL')
                              if (firstGap) dispatch({ type: 'SELECT_FINDING', id: firstGap.findingId })
                            }}
                            className="text-[8px] font-bold text-[#ef4444] bg-tv-sev-crit-bg border border-[#7f1d1d] rounded-[2px] px-1.5 py-0.5 hover:bg-tv-sev-crit-dark transition-colors"
                            title="View critical gap finding"
                          >
                            {critCount} crit
                          </button>
                        )}
                        {highCount > 0 && (
                          <span className="text-[8px] font-bold text-[#f97316] bg-tv-sev-high-bg border border-[#7c2d12] rounded-[2px] px-1.5 py-0.5">
                            {highCount} high
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-[5px] bg-tv-bg-hover rounded-full overflow-hidden">
                      <div
                        className={cn('h-full rounded-full transition-all',
                          item.completionPct < 30 ? 'bg-[#dc2626]' :
                          item.completionPct < 60 ? 'bg-[#ea580c]' :
                          item.completionPct < 80 ? 'bg-[#d97706]' : 'bg-[#16a34a]'
                        )}
                        style={{ width: `${item.completionPct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-tv-text-secondary w-8 text-right shrink-0">{item.completionPct}%</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Control status */}
        <div className="bg-tv-bg-base border border-tv-border rounded-md overflow-hidden">
          <div className="px-4 py-2.5 bg-tv-bg-panel border-b border-tv-border flex items-center justify-between">
            <span className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">Control Implementation Status</span>
            {notStartedControls > 0 && (
              <span className="font-mono text-[8px] text-[#ef4444] bg-tv-sev-crit-bg border border-[#7f1d1d] rounded-[2px] px-1.5 py-0.5">
                {notStartedControls} NOT STARTED
              </span>
            )}
          </div>
          <div className="divide-y divide-tv-border">
            {complianceControls.map((item) => {
              const urgencyCls = CONTROL_STATUS_URGENCY[item.status] ?? 'border-l-tv-border'
              return (
                <div
                  key={item.control}
                  className={cn('px-4 py-3 border-l-[3px]', urgencyCls)}
                >
                  <div className="flex items-center justify-between mb-1.5 gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium text-tv-text-primary">{item.control}</span>
                      {item.status === 'NOT STARTED' && (
                        <span className="ml-2 text-[8px] text-[#ef4444] font-bold uppercase">⚠ Immediate Action</span>
                      )}
                    </div>
                    <ComplianceStatusBadge status={item.status} />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-[4px] bg-tv-bg-hover rounded-full overflow-hidden">
                      <div
                        className={cn('h-full rounded-full transition-all',
                          item.completionPct < 10 ? 'bg-[#dc2626]' :
                          item.completionPct < 30 ? 'bg-[#ea580c]' :
                          item.completionPct < 60 ? 'bg-[#d97706]' : 'bg-[#16a34a]'
                        )}
                        style={{ width: `${item.completionPct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-tv-text-secondary w-8 text-right shrink-0">{item.completionPct}%</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Gap register — audit workbench */}
      {complianceGaps.length > 0 && (
        <div className="bg-tv-bg-base border border-tv-border rounded-md overflow-hidden">
          <div className="px-4 py-2.5 bg-tv-bg-panel border-b border-tv-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">Compliance Gap Register</span>
              <span className="font-mono text-[8px] text-tv-text-subtle">— click finding to inspect · Add to Plan to track remediation</span>
            </div>
            <span className="font-mono text-[8px] text-tv-text-muted">{complianceGaps.length} gaps</span>
          </div>

          <div className="divide-y divide-tv-border">
            {complianceGaps.map((gap, i) => {
              const finding = findingForGap(gap.findingId)
              const isInPlan = !!actionPlan[gap.findingId]
              const tlCls = TIMELINE_CLS[gap.timeline] ?? 'text-tv-text-secondary bg-tv-bg-raised border-tv-border'
              const severityBorderColor = gap.severity === 'CRITICAL' ? '#dc2626' : gap.severity === 'HIGH' ? '#ea580c' : '#d97706'

              return (
                <div
                  key={i}
                  className="px-4 py-3 hover:bg-tv-bg-hover transition-colors"
                  style={{ borderLeft: `3px solid ${severityBorderColor}22` }}
                >
                  <div className="flex items-start justify-between gap-3">
                    {/* Left: finding + gap info */}
                    <div className="flex-1 min-w-0">
                      {/* Row 1: finding ID + severity + requirement */}
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <FindingIdBadge
                          id={gap.findingId}
                          onClick={() => dispatch({ type: 'SELECT_FINDING', id: gap.findingId })}
                        />
                        <span className={cn(
                          'font-mono text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-[2px] border',
                          gap.severity === 'CRITICAL' ? 'text-[#ef4444] bg-tv-sev-crit-bg border-[#7f1d1d]' :
                          gap.severity === 'HIGH'     ? 'text-[#f97316] bg-tv-sev-high-bg border-[#7c2d12]' :
                          'text-[#f59e0b] bg-tv-sev-med-bg border-[#78350f]'
                        )}>
                          {gap.severity}
                        </span>
                        <span className="text-[9px] font-mono text-[#3b82f6] bg-tv-accent-bg border border-tv-accent rounded-[2px] px-1.5 py-0.5">
                          {gap.complianceRequirement}
                        </span>
                        <span className={cn('font-mono text-[8px] font-bold border rounded-[2px] px-1.5 py-0.5', tlCls)}>
                          {gap.timeline}
                        </span>
                      </div>

                      {/* Row 2: Finding title */}
                      {finding && (
                        <button
                          onClick={() => dispatch({ type: 'SELECT_FINDING', id: gap.findingId })}
                          className="text-[11px] font-medium text-tv-text-primary hover:text-tv-accent-text transition-colors text-left mb-1"
                        >
                          {finding.title}
                        </button>
                      )}

                      {/* Row 3: Gap description */}
                      <p className="text-[10px] text-tv-text-secondary mb-1.5" title={gap.gapDescription}>
                        {gap.gapDescription}
                      </p>

                      {/* Row 4: Evidence needed */}
                      <div className="flex items-start gap-1.5">
                        <span className="font-mono text-[8px] text-tv-text-muted shrink-0 mt-0.5">Evidence needed:</span>
                        <span className="text-[9px] text-tv-text-muted italic">{gap.requiredEvidence}</span>
                      </div>
                    </div>

                    {/* Right: Add to plan */}
                    <div className="shrink-0 flex flex-col items-end gap-2">
                      <button
                        onClick={() => dispatch({ type: 'TOGGLE_ACTION_PLAN', findingId: gap.findingId })}
                        className={cn(
                          'px-2.5 py-1.5 rounded-[3px] border text-[9px] font-semibold transition-all whitespace-nowrap',
                          isInPlan
                            ? 'bg-tv-sev-low-bg text-[#22c55e] border-[#14532d]'
                            : 'bg-tv-bg-base text-tv-text-muted border-tv-border hover:border-tv-accent hover:text-tv-accent-text'
                        )}
                      >
                        {isInPlan ? '✓ In Plan' : '+ Plan'}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
