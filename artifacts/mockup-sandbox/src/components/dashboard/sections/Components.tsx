import { REPORT } from '../../../lib/data'
import { useDispatch } from '../../../store/DashboardStore'
import { SeverityBadge, EvidenceBlock, SectionHeading } from '../Primitives'
import { getSeverityTokens } from '../../../lib/severity'
import { cn } from '../../../lib/utils'

export function ComponentSection() {
  const dispatch = useDispatch()
  const { archComponents } = REPORT

  return (
    <section id="section-components" className="mb-10">
      <SectionHeading
        number={8}
        title="Component Analysis"
        subtitle={`${archComponents.length} architectural components assessed for threat exposure`}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {archComponents.map(comp => {
          const t = getSeverityTokens(comp.severity)
          return (
            <div
              key={comp.id}
              className={cn(
                'bg-tv-bg-panel border rounded-[0_6px_6px_0] border-l-[3px] flex flex-col',
                t.border
              )}
              style={{ borderLeftColor: comp.severity === 'CRITICAL' ? '#dc2626' : comp.severity === 'HIGH' ? '#ea580c' : comp.severity === 'MEDIUM' ? '#d97706' : '#16a34a' }}
            >
              {/* Header */}
              <div className="px-4 py-3 border-b border-tv-border flex items-center justify-between">
                <p className="text-[12px] font-bold text-tv-text-primary flex-1 min-w-0 truncate">{comp.title}</p>
                <SeverityBadge severity={comp.severity} size="sm" />
              </div>

              <div className="px-4 py-3 flex-1 space-y-3">
                {/* Evidence */}
                <EvidenceBlock quote={comp.evidence} sourceDoc={comp.sourceDoc} />

                {/* Threats */}
                {comp.threats.length > 0 && (
                  <div>
                    <p className="font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-2">Threat Exposure</p>
                    <div className="space-y-1.5">
                      {comp.threats.map((threat, i) => {
                        const tt = getSeverityTokens(threat.severity)
                        return (
                          <div key={i} className="flex items-center justify-between">
                            <span className="text-[11px] text-tv-text-secondary flex-1 truncate">{threat.label}</span>
                            <span className={cn('font-mono text-[10px] font-bold flex-shrink-0 ml-2', tt.textBright)}>
                              → {threat.severity}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Mitigation */}
                {comp.mitigation && (
                  <div className="bg-tv-sev-low-bg border border-[#14532d] rounded-[3px] px-3 py-2">
                    <p className="font-mono text-[8px] text-[#16a34a] uppercase tracking-widest mb-1">Mitigation</p>
                    <p className="text-[10px] text-[#86efac] leading-relaxed">{comp.mitigation}</p>
                  </div>
                )}
              </div>

              {/* Drill link */}
              <div className="px-4 py-2 border-t border-tv-border">
                <button
                  onClick={() => dispatch({ type: 'DRILL_FINDINGS', filters: {} })}
                  className="text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors"
                >
                  View related findings →
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
