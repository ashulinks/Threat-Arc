import { REPORT } from '../../../lib/data'
import { useDispatch } from '../../../store/DashboardStore'
import { SeverityBadge, PriorityBadge, SectionHeading, ProgressBar } from '../Primitives'
import { getSeverityTokens } from '../../../lib/severity'
import { cn } from '../../../lib/utils'

export function AIRiskSection() {
  const dispatch = useDispatch()
  const { aiRiskDomains } = REPORT

  return (
    <section id="section-ai-risk" className="mb-10">
      <SectionHeading
        number={7}
        title="AI Risk Assessment"
        subtitle="AI-specific risk domains with scored items — click linked items for full finding detail"
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {aiRiskDomains.map(domain => {
          const t = getSeverityTokens(domain.grade)
          return (
            <div key={domain.id} className={cn('bg-tv-bg-panel border rounded-md overflow-hidden', t.border)}>
              {/* Header */}
              <div className={cn('px-4 py-3 border-b flex items-center justify-between', t.bgCard, t.border)}>
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={domain.grade} />
                  <span className="text-[13px] font-bold text-tv-text-primary">{domain.title}</span>
                </div>
                <span className="text-[10px] text-tv-text-muted">{domain.findingCount} finding{domain.findingCount !== 1 ? 's' : ''}</span>
              </div>

              {/* Items */}
              <div className="divide-y divide-tv-border">
                {domain.items.map((item, i) => {
                  const st = getSeverityTokens(item.severity)
                  const isClickable = !!item.linkedFindingId
                  return (
                    <div
                      key={i}
                      onClick={() => isClickable && dispatch({ type: 'SELECT_FINDING', id: item.linkedFindingId! })}
                      className={cn(
                        'flex items-center gap-3 px-4 py-2.5 transition-colors',
                        i % 2 === 0 ? 'bg-tv-bg-panel' : 'bg-tv-bg-deep',
                        isClickable ? 'cursor-pointer hover:bg-tv-bg-hover' : 'cursor-default'
                      )}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] text-tv-text-secondary truncate">{item.label}</span>
                          {item._gap && <span className="text-tv-text-muted text-[9px]" title={item._gap}>★</span>}
                          {isClickable && <span className="text-[9px] text-[#3b82f6]">→</span>}
                        </div>
                        <ProgressBar value={item.score} max={25} severity={item.severity} height={2} className="mt-1 max-w-[120px]" />
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <PriorityBadge priority={item.priority} />
                        <span className={cn('font-mono font-bold text-[12px]', st.textBright)}>
                          {item.likelihood}×{item.impact}={item.score}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-3 flex items-center gap-3 text-[10px] text-tv-text-muted">
        <span>Score = Likelihood × Impact (max 25)</span>
        <span>·</span>
        <span>★ Indicative data — tracing to report in progress</span>
        <span>·</span>
        <span>→ Click to open linked finding</span>
      </div>
    </section>
  )
}
