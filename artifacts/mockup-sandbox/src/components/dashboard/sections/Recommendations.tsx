import { useDashboard, useDispatch } from '../../../store/DashboardStore'
import { REPORT } from '../../../lib/data'
import { SectionHeading, PriorityBadge, FindingIdBadge, SeverityBadge } from '../Primitives'
import { cn } from '../../../lib/utils'
import type { Priority } from '../../../types'

const PRIORITY_META: Record<Priority, { label: string; border: string; tab: string; activeTab: string; bar: string; summaryBg: string }> = {
  P0: { label: 'Immediate — 0–30 days',   border: '#dc2626', tab: 'hover:text-[#ef4444]', activeTab: 'border-b-[#ef4444] text-[#ef4444] bg-tv-bg-panel', bar: 'bg-[#dc2626]', summaryBg: 'bg-tv-sev-crit-bg border-[#7f1d1d]' },
  P1: { label: 'Short-term — 30–90 days', border: '#ea580c', tab: 'hover:text-[#f97316]', activeTab: 'border-b-[#f97316] text-[#f97316] bg-tv-bg-panel', bar: 'bg-[#ea580c]', summaryBg: 'bg-tv-sev-high-bg border-[#7c2d12]' },
  P2: { label: 'Mid-term — 90–180 days',  border: '#d97706', tab: 'hover:text-[#f59e0b]', activeTab: 'border-b-[#d97706] text-[#f59e0b] bg-tv-bg-panel', bar: 'bg-[#d97706]', summaryBg: 'bg-tv-sev-med-bg border-[#78350f]' },
}

function OwnerChip({ owner }: { owner: string }) {
  const abbr = owner.split(' ').map(w => w[0]).join('').slice(0, 4).toUpperCase()
  return (
    <span className="inline-flex items-center gap-1 bg-tv-accent-bg border border-tv-border rounded-[3px] px-1.5 py-0.5">
      <span className="font-mono text-[7px] text-tv-text-muted font-bold">{abbr}</span>
      <span className="text-[9px] text-tv-text-secondary">{owner}</span>
    </span>
  )
}

function TimelineChip({ timeline }: { timeline: string }) {
  const weeks = parseInt(timeline)
  const cls = weeks <= 4
    ? 'text-[#ef4444] bg-tv-sev-crit-bg border-[#7f1d1d]'
    : weeks <= 8
    ? 'text-[#f97316] bg-tv-sev-high-bg border-[#7c2d12]'
    : 'text-[#f59e0b] bg-tv-sev-med-bg border-[#78350f]'
  return (
    <span className={cn('inline-flex items-center font-mono text-[8px] font-bold px-1.5 py-0.5 rounded-[2px] border', cls)}>
      ⏱ {timeline}
    </span>
  )
}

export function RecommendationsSection() {
  const { activeRecTab, actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const { recommendations, findings } = REPORT

  const tabs: Priority[] = ['P0', 'P1', 'P2']
  const filtered = recommendations.filter(r => r.priority === activeRecTab)

  function findingForId(id: string) {
    return findings.find(f => f.id === id)
  }

  function getAddedToPlancCount(linkedFindingIds: string[]) {
    return linkedFindingIds.filter(id => findingForId(id) && !!actionPlan[id]).length
  }

  function allLinkedInPlan(linkedFindingIds: string[]) {
    const realIds = linkedFindingIds.filter(id => !!findingForId(id))
    return realIds.length > 0 && realIds.every(id => !!actionPlan[id])
  }

  function toggleAllLinked(linkedFindingIds: string[]) {
    const realIds = linkedFindingIds.filter(id => !!findingForId(id))
    const allIn = realIds.every(id => !!actionPlan[id])
    realIds.forEach(id => {
      if (allIn) {
        if (actionPlan[id]) dispatch({ type: 'TOGGLE_ACTION_PLAN', findingId: id })
      } else {
        if (!actionPlan[id]) dispatch({ type: 'TOGGLE_ACTION_PLAN', findingId: id })
      }
    })
  }

  return (
    <section id="section-recommendations" className="mb-10">
      <SectionHeading
        number={9}
        title="Prioritized Remediation Roadmap"
        subtitle={`${recommendations.length} remediation actions — prioritized by risk reduction impact`}
      />

      {/* Priority tab bar */}
      <div className="flex border-b border-tv-border mb-5 overflow-x-auto">
        {tabs.map(tab => {
          const count  = recommendations.filter(r => r.priority === tab).length
          const c      = PRIORITY_META[tab]
          const isActive = activeRecTab === tab
          const totalRiskReduction = recommendations.filter(r => r.priority === tab)
            .reduce((sum, r) => sum + r.riskReductionPct, 0)
          const avgRR = count > 0 ? Math.round(totalRiskReduction / count) : 0
          return (
            <button
              key={tab}
              onClick={() => dispatch({ type: 'SET_REC_TAB', priority: tab })}
              className={cn(
                'flex items-center gap-2.5 px-5 py-2.5 text-[11px] font-semibold border-b-[2px] whitespace-nowrap transition-all',
                isActive ? `${c.activeTab} border-b-2` : `border-b-transparent text-tv-text-muted ${c.tab}`
              )}
            >
              <PriorityBadge priority={tab} />
              <span>{c.label}</span>
              <span className={cn('font-mono text-[9px]', isActive ? '' : 'text-tv-text-muted')}>
                {count} recs · avg {avgRR}% risk↓
              </span>
            </button>
          )
        })}
      </div>

      {/* Cards */}
      <div className="space-y-5">
        {filtered.map(rec => {
          const c = PRIORITY_META[rec.priority]
          const realLinkedIds = rec.linkedFindingIds.filter(id => !!findingForId(id))
          const allIn = allLinkedInPlan(realLinkedIds)
          const addedCount = getAddedToPlancCount(realLinkedIds)

          const critCount = realLinkedIds.filter(id => findingForId(id)?.severity === 'CRITICAL').length
          const highCount = realLinkedIds.filter(id => findingForId(id)?.severity === 'HIGH').length

          return (
            <div
              key={rec.id}
              className="bg-tv-bg-base border border-tv-border rounded-md overflow-hidden"
              style={{ borderLeft: `3px solid ${c.border}` }}
            >
              {/* Header */}
              <div className="px-5 py-4 border-b border-tv-border">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {/* ID + priority + owner + timeline */}
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <span className="font-mono text-[9px] text-tv-text-muted">{rec.id}</span>
                      <PriorityBadge priority={rec.priority} />
                      <OwnerChip owner={rec.owner} />
                      <TimelineChip timeline={rec.timeline} />
                    </div>
                    <p className="text-[14px] font-bold text-tv-text-primary leading-snug">{rec.title}</p>

                    {/* Coverage summary */}
                    {(critCount > 0 || highCount > 0) && (
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className="text-[9px] text-tv-text-muted">Covers:</span>
                        {critCount > 0 && (
                          <span className="text-[9px] font-bold text-[#ef4444] bg-tv-sev-crit-bg border border-[#7f1d1d] rounded-[2px] px-1.5 py-0.5">
                            {critCount} critical
                          </span>
                        )}
                        {highCount > 0 && (
                          <span className="text-[9px] font-bold text-[#f97316] bg-tv-sev-high-bg border border-[#7c2d12] rounded-[2px] px-1.5 py-0.5">
                            {highCount} high
                          </span>
                        )}
                        <span className="text-[9px] text-tv-text-muted">findings</span>
                      </div>
                    )}
                  </div>

                  {/* Risk reduction + Add to plan */}
                  <div className="flex-shrink-0 flex flex-col items-end gap-3">
                    <div className="text-right">
                      <p className="font-mono text-[9px] text-tv-text-muted mb-1 uppercase tracking-widest">Est. Risk Reduction</p>
                      <p className="font-mono font-bold text-[20px] leading-none text-[#3b82f6]">{rec.riskReductionPct}%</p>
                      <div className="w-[80px] h-[3px] bg-tv-bg-raised mt-1.5 rounded-full overflow-hidden">
                        <div className={cn('h-full rounded-full', c.bar)} style={{ width: `${rec.riskReductionPct}%` }} />
                      </div>
                    </div>
                    {realLinkedIds.length > 0 && (
                      <button
                        onClick={() => toggleAllLinked(realLinkedIds)}
                        className={cn(
                          'flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border text-[9px] font-semibold transition-all whitespace-nowrap',
                          allIn
                            ? 'bg-tv-sev-low-bg text-[#22c55e] border-[#14532d] hover:bg-tv-sev-low-bg'
                            : 'bg-tv-bg-panel text-tv-text-muted border-tv-border hover:border-tv-accent hover:text-tv-accent-text'
                        )}
                      >
                        {allIn
                          ? `✓ All in plan (${addedCount}/${realLinkedIds.length})`
                          : `+ Add ${realLinkedIds.length} finding${realLinkedIds.length !== 1 ? 's' : ''} to plan`}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Steps + Linked findings */}
              <div className="px-5 py-4 grid grid-cols-1 xl:grid-cols-2 gap-5">
                {/* Steps */}
                {rec.steps.length > 0 && (
                  <div>
                    <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-2.5">Remediation Steps</p>
                    <ol className="space-y-2">
                      {rec.steps.map((step, i) => (
                        <li key={i} className="flex gap-2.5 text-[11px] text-tv-text-secondary">
                          <span className="font-mono text-[8px] text-[#3b82f6] bg-tv-accent-bg border border-tv-accent rounded-full w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5 font-bold">
                            {i + 1}
                          </span>
                          <span className="leading-snug">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Linked findings with severity context */}
                {rec.linkedFindingIds.length > 0 && (
                  <div>
                    <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-2.5">
                      Linked Findings
                      <span className="ml-2 normal-case text-tv-text-subtle">click to inspect</span>
                    </p>
                    <div className="space-y-1.5">
                      {rec.linkedFindingIds.map(id => {
                        const f = findingForId(id)
                        const isInPlan = !!actionPlan[id]
                        if (!f) {
                          return (
                            <div key={id} className="flex items-center gap-2 opacity-40">
                              <span className="font-mono text-[8px] text-tv-text-muted bg-tv-bg-base border border-tv-border rounded-[2px] px-1.5 py-0.5">{id}</span>
                              <span className="text-[9px] text-tv-text-subtle">non-finding reference</span>
                            </div>
                          )
                        }
                        return (
                          <div
                            key={id}
                            onClick={() => dispatch({ type: 'SELECT_FINDING', id })}
                            className="flex items-center gap-2 cursor-pointer hover:bg-tv-bg-raised rounded-[3px] px-1.5 py-1 transition-colors group"
                          >
                            <FindingIdBadge id={id} />
                            <SeverityBadge severity={f.severity} size="sm" />
                            <span className="text-[10px] text-tv-text-secondary group-hover:text-tv-text-primary flex-1 truncate transition-colors">
                              {f.title}
                            </span>
                            {isInPlan && (
                              <span className="text-[8px] text-[#22c55e] bg-tv-sev-low-bg border border-[#14532d] rounded-[2px] px-1 py-0.5 shrink-0">
                                ✓ Plan
                              </span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )
        })}

        {filtered.length === 0 && (
          <div className="text-center py-10 text-[12px] text-tv-text-muted">
            No {activeRecTab} recommendations in this dataset
          </div>
        )}
      </div>
    </section>
  )
}
