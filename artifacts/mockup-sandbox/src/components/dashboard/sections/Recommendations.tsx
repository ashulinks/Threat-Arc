import { useDashboard, useDispatch } from '../../../store/DashboardStore'
import { REPORT } from '../../../lib/data'
import { SectionHeading, PriorityBadge, FindingIdBadge } from '../Primitives'
import { cn } from '../../../lib/utils'
import type { Priority } from '../../../types'

const PRIORITY_LABELS: Record<Priority, string> = {
  P0: 'Immediate (0–30 days)',
  P1: 'Short-term (30–90 days)',
  P2: 'Mid-term (90–180 days)',
}

const PRIORITY_COLORS: Record<Priority, { tab: string; activeTab: string; bar: string }> = {
  P0: { tab: 'hover:text-[#ef4444]', activeTab: 'border-b-[#ef4444] text-[#ef4444]', bar: 'bg-[#dc2626]' },
  P1: { tab: 'hover:text-[#f97316]', activeTab: 'border-b-[#f97316] text-[#f97316]', bar: 'bg-[#ea580c]' },
  P2: { tab: 'hover:text-[#f59e0b]', activeTab: 'border-b-[#f59e0b] text-[#f59e0b]', bar: 'bg-[#d97706]' },
}

export function RecommendationsSection() {
  const { activeRecTab, actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const { recommendations } = REPORT

  const tabs: Priority[] = ['P0', 'P1', 'P2']
  const filtered = recommendations.filter(r => r.priority === activeRecTab)

  return (
    <section id="section-recommendations" className="mb-10">
      <SectionHeading
        number={9}
        title="Recommendations"
        subtitle={`${recommendations.length} remediation actions — prioritized by risk reduction impact`}
      />

      {/* Priority tabs */}
      <div className="flex border-b border-[#1c2d47] mb-5 overflow-x-auto">
        {tabs.map(tab => {
          const count = recommendations.filter(r => r.priority === tab).length
          const c = PRIORITY_COLORS[tab]
          const isActive = activeRecTab === tab
          return (
            <button
              key={tab}
              onClick={() => dispatch({ type: 'SET_REC_TAB', priority: tab })}
              className={cn(
                'flex items-center gap-2 px-5 py-2.5 text-[11px] font-semibold border-b-[2px] whitespace-nowrap transition-all',
                isActive
                  ? `${c.activeTab} bg-[#111b2e]`
                  : `border-b-transparent text-[#4f6a96] ${c.tab}`
              )}
            >
              <PriorityBadge priority={tab} />
              <span>{PRIORITY_LABELS[tab]}</span>
              <span className={cn('font-mono text-[10px]', isActive ? '' : 'text-[#4f6a96]')}>({count})</span>
            </button>
          )
        })}
      </div>

      {/* Recommendation cards */}
      <div className="space-y-4">
        {filtered.map(rec => {
          const c = PRIORITY_COLORS[rec.priority]
          const hasLinked = rec.linkedFindingIds.length > 0
          return (
            <div
              key={rec.id}
              className="bg-[#0d1424] border border-[#1c2d47] border-l-[3px] rounded-[0_6px_6px_0]"
              style={{
                borderLeftColor: rec.priority === 'P0' ? '#dc2626' : rec.priority === 'P1' ? '#ea580c' : '#d97706'
              }}
            >
              {/* Rec header */}
              <div className="px-5 py-4 border-b border-[#1c2d47] flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="font-mono text-[9px] text-[#4f6a96]">{rec.id}</span>
                    <PriorityBadge priority={rec.priority} />
                  </div>
                  <p className="text-[13px] font-bold text-[#f0f4ff]">{rec.title}</p>
                  <div className="flex items-center gap-4 mt-1.5">
                    <span className="text-[10px] text-[#4f6a96]">⏱ {rec.timeline}</span>
                    <span className="text-[10px] text-[#4f6a96]">Owner: {rec.owner}</span>
                  </div>
                </div>
                <div className="flex-shrink-0 text-right">
                  <p className="font-mono text-[10px] text-[#4f6a96] mb-1">Risk Reduction</p>
                  <p className="font-mono font-bold text-[16px] text-[#3b82f6]">{rec.riskReductionPct}%</p>
                  <div className="w-[80px] h-[3px] bg-[#111b2e] mt-1">
                    <div className={cn('h-full', c.bar)} style={{ width: `${rec.riskReductionPct}%` }} />
                  </div>
                </div>
              </div>

              {/* Steps */}
              <div className="px-5 py-4">
                {rec.steps.length > 0 && (
                  <div className="mb-4">
                    <p className="font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-2">Remediation Steps</p>
                    <ol className="space-y-1.5">
                      {rec.steps.map((step, i) => (
                        <li key={i} className="flex gap-2 text-[11px] text-[#8fa3c8]">
                          <span className="font-mono text-[9px] text-[#4f6a96] flex-shrink-0 mt-0.5">{i + 1}.</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Linked findings */}
                {hasLinked && (
                  <div>
                    <p className="font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-2">Linked Findings</p>
                    <div className="flex flex-wrap gap-1.5">
                      {rec.linkedFindingIds.map(id => (
                        <FindingIdBadge
                          key={id}
                          id={id}
                          onClick={() => dispatch({ type: 'SELECT_FINDING', id })}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )
        })}

        {filtered.length === 0 && (
          <div className="text-center py-10 text-[12px] text-[#4f6a96]">
            No {activeRecTab} recommendations in this dataset
          </div>
        )}
      </div>
    </section>
  )
}
