import { REPORT } from '../../../lib/data'
import { getSeverityTokens } from '../../../lib/severity'
import { SectionHeading } from '../Primitives'
import { cn } from '../../../lib/utils'

// Phase numbers keyed to the JSON phase name values (not verbose alt names)
const PHASE_NUMBER: Record<string, string> = {
  Recon:      '01',
  Weaponize:  '02',
  Deliver:    '03',
  Exploit:    '04',
  Install:    '05',
  C2:         '06',
  Impact:     '07',
  Cover:      '08',
}

export function KillChainSection() {
  const { killChain } = REPORT

  return (
    <section id="section-kill-chain" className="mb-10">
      <SectionHeading
        number={4}
        title="Kill Chain Analysis"
        subtitle={`Scenario: ${killChain.scenario}`}
      />

      {/* Scenario Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Severity', value: killChain.severity, isSev: true },
          { label: 'Impact Estimate', value: killChain.impactEstimate },
          { label: 'Clients at Risk', value: String(killChain.clientsAtRisk) },
          { label: 'Detection Window', value: killChain.detectionWindow },
        ].map(item => (
          <div key={item.label} className="bg-tv-bg-panel border border-tv-border rounded-[3px] px-4 py-3">
            <p className="font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-1">{item.label}</p>
            {item.isSev ? (
              <p className="text-[14px] font-bold text-[#ef4444]">{item.value}</p>
            ) : (
              <p className="font-mono text-[12px] font-bold text-tv-text-primary">{item.value}</p>
            )}
          </div>
        ))}
      </div>

      {/* Phase Strip */}
      <div className="overflow-x-auto">
        <div className="flex items-stretch gap-0 min-w-[900px]">
          {killChain.phases.map((phase, i) => {
            const t = getSeverityTokens(phase.windowSeverity)
            const isAlert = phase.windowSeverity === 'CRITICAL' || phase.windowSeverity === 'HIGH'
            const isLast = i === killChain.phases.length - 1

            return (
              <div key={phase.phase} className="flex items-stretch flex-1">
                <div className={cn(
                  'flex-1 border rounded-[3px] p-3',
                  isAlert
                    ? `${t.bgCard} ${t.border}`
                    : 'bg-tv-bg-panel border-tv-border'
                )}>
                  {/* Phase number */}
                  <div className={cn(
                    'w-9 h-9 rounded-none flex items-center justify-center mb-2 border font-mono font-bold text-[11px]',
                    isAlert
                      ? `${t.bgCard} ${t.border} ${t.textBright}`
                      : 'bg-tv-bg-raised border-tv-border text-tv-text-muted'
                  )}>
                    {PHASE_NUMBER[phase.phase] ?? String(i + 1).padStart(2, '0')}
                  </div>

                  <p className={cn('text-[10px] font-bold uppercase tracking-wider mb-1.5', isAlert ? t.textBright : 'text-tv-text-primary')}>
                    {phase.phase}
                  </p>

                  <p className="text-[10px] text-tv-text-secondary leading-relaxed mb-2 line-clamp-3">
                    {phase.detail}
                  </p>

                  {/* Source doc */}
                  <span className="inline-flex font-mono text-[8px] text-tv-text-muted bg-tv-bg-base border border-tv-border rounded-[2px] px-1.5 py-0.5 mb-2 block w-fit truncate max-w-full">
                    {phase.sourceDoc}
                  </span>

                  {/* Time window */}
                  <div className={cn(
                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] border',
                    isAlert ? `${t.bgCard} ${t.border}` : 'bg-tv-bg-raised border-tv-border'
                  )}>
                      <span className={cn('font-mono text-[8px] font-bold', isAlert ? t.textBright : 'text-tv-text-muted')}>
                      {phase.timeWindow}
                    </span>
                  </div>
                </div>

                {/* Connector arrow */}
                {!isLast && (
                  <div className="flex items-center px-1 flex-shrink-0">
                    <svg width="16" height="16" viewBox="0 0 16 16">
                      <line x1="0" y1="8" x2="10" y2="8" stroke="var(--tv-border-med)" strokeWidth="1" />
                      <polygon points="10,5 16,8 10,11" fill="var(--tv-border-med)" />
                    </svg>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Source docs */}
      <div className="mt-3 flex items-center gap-2 flex-wrap">
        <span className="font-mono text-[9px] text-tv-text-muted uppercase tracking-widest">Source documents:</span>
        {killChain.sourceDocs.map(doc => (
          <span key={doc} className="font-mono text-[9px] text-tv-text-muted bg-tv-bg-raised border border-tv-border rounded-[2px] px-1.5 py-0.5">
            {doc}
          </span>
        ))}
      </div>
    </section>
  )
}
