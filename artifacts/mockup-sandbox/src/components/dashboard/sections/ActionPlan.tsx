import { useDashboard, useDispatch } from '../../../store/DashboardStore'
import { getFindingById } from '../../../lib/data'
import { SeverityBadge, PriorityBadge, FindingIdBadge, SectionHeading, StatusBadge } from '../Primitives'
import { cn } from '../../../lib/utils'
import type { ActionPlanItem } from '../../../types'

const STATUS_OPTIONS: ActionPlanItem['status'][] = ['Open', 'In Progress', 'Complete', 'Deferred']

export function ActionPlanSection() {
  const { actionPlan } = useDashboard()
  const dispatch = useDispatch()

  const items = Object.values(actionPlan)
  const counts = {
    total: items.length,
    open: items.filter(i => i.status === 'Open').length,
    inProgress: items.filter(i => i.status === 'In Progress').length,
    complete: items.filter(i => i.status === 'Complete').length,
    deferred: items.filter(i => i.status === 'Deferred').length,
  }

  function handleExport() {
    const lines = items.map(item => {
      const f = getFindingById(item.findingId)
      return `${item.findingId}: ${f?.title ?? ''}\n  Status: ${item.status}\n  Assignee: ${item.assignee || '—'}\n  Due: ${item.dueDate || '—'}\n  Notes: ${item.notes || '—'}`
    })
    const blob = new Blob([lines.join('\n\n')], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'AIOP_Action_Plan.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section id="section-action-plan" className="mb-10">
      <SectionHeading
        number={11}
        title="Action Plan"
        subtitle="Curated remediation tracker — add findings from any section via '+ Plan'"
      />

      {/* Summary strip */}
      <div className="bg-[#0d1424] border border-[#1c2d47] rounded-md mb-5 overflow-hidden">
        <div className="grid grid-cols-2 md:grid-cols-5 divide-x divide-[#1c2d47]">
          {[
            { label: 'Total Items', value: counts.total, color: 'text-[#f0f4ff]' },
            { label: 'Open', value: counts.open, color: 'text-[#ef4444]' },
            { label: 'In Progress', value: counts.inProgress, color: 'text-[#3b82f6]' },
            { label: 'Complete', value: counts.complete, color: 'text-[#22c55e]' },
            { label: 'Deferred', value: counts.deferred, color: 'text-[#4f6a96]' },
          ].map(stat => (
            <div key={stat.label} className="px-5 py-4">
              <p className={cn('font-bold text-[22px] leading-none mb-1', stat.color)}>{stat.value}</p>
              <p className="font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-[11px] text-[#4f6a96]">
          {items.length === 0
            ? 'Add findings from the Findings table, MITRE Map, or finding detail modals'
            : `${items.length} item${items.length !== 1 ? 's' : ''} in plan`}
        </p>
        <div className="flex gap-2">
          {items.length > 0 && (
            <>
              <button
                onClick={handleExport}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#03160a] border border-[#14532d] text-[#22c55e] rounded-[3px] text-[10px] font-semibold hover:bg-[#021208] transition-colors"
              >
                ↓ Export Plan
              </button>
              <button
                onClick={() => dispatch({ type: 'CLEAR_ACTION_PLAN' })}
                className="px-3 py-1.5 bg-[#1f0a0d] border border-[#7f1d1d] text-[#ef4444] rounded-[3px] text-[10px] font-semibold hover:bg-[#1a0608] transition-colors"
              >
                Clear All
              </button>
            </>
          )}
        </div>
      </div>

      {/* Empty state */}
      {items.length === 0 && (
        <div className="bg-[#0d1424] border border-[#1c2d47] rounded-md py-16 text-center">
          <p className="text-[32px] mb-3 text-[#243552]">☑</p>
          <p className="text-[13px] font-medium text-[#4f6a96] mb-1">No items in your Action Plan yet</p>
          <p className="text-[11px] text-[#2d4268]">Browse the findings table and click '+ Plan' on any issue</p>
          <button
            onClick={() => {
              const el = document.getElementById('section-findings')
              el?.scrollIntoView({ behavior: 'smooth' })
            }}
            className="mt-4 text-[11px] text-[#3b82f6] hover:text-[#93c5fd] transition-colors"
          >
            Go to Findings →
          </button>
        </div>
      )}

      {/* Items */}
      <div className="space-y-4">
        {items.map(item => {
          const finding = getFindingById(item.findingId)
          if (!finding) return null
          return (
            <div key={item.findingId} className="bg-[#0d1424] border border-[#1c2d47] rounded-md overflow-hidden">
              {/* Item header */}
              <div
                className={cn(
                  'px-5 py-3 border-b border-[#1c2d47] flex items-center justify-between border-l-[3px]',
                  finding.severity === 'CRITICAL' ? 'border-l-[#dc2626]' :
                  finding.severity === 'HIGH' ? 'border-l-[#ea580c]' :
                  finding.severity === 'MEDIUM' ? 'border-l-[#d97706]' : 'border-l-[#16a34a]'
                )}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <FindingIdBadge
                    id={finding.id}
                    onClick={() => dispatch({ type: 'SELECT_FINDING', id: finding.id })}
                  />
                  <SeverityBadge severity={finding.severity} size="sm" />
                  <PriorityBadge priority={finding.priority} />
                  <p className="text-[12px] font-medium text-[#f0f4ff] truncate">{finding.title}</p>
                </div>
                <button
                  onClick={() => dispatch({ type: 'TOGGLE_ACTION_PLAN', findingId: item.findingId })}
                  className="ml-3 text-[#4f6a96] hover:text-[#ef4444] transition-colors text-[12px] flex-shrink-0"
                  title="Remove from plan"
                >
                  ✕
                </button>
              </div>

              {/* Item fields */}
              <div className="px-5 py-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* Status */}
                <div>
                  <label className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-1.5">Status</label>
                  <select
                    value={item.status}
                    onChange={e => dispatch({
                      type: 'UPDATE_ACTION_PLAN',
                      findingId: item.findingId,
                      patch: { status: e.target.value as ActionPlanItem['status'] }
                    })}
                    className="w-full bg-[#0a1020] border border-[#1c2d47] rounded-[3px] text-[11px] px-2 py-1.5 outline-none hover:border-[#243552] transition-colors"
                    style={{
                      color: item.status === 'Open' ? '#ef4444' :
                             item.status === 'In Progress' ? '#3b82f6' :
                             item.status === 'Complete' ? '#22c55e' : '#4f6a96'
                    }}
                  >
                    {STATUS_OPTIONS.map(s => (
                      <option key={s} value={s} style={{ color: '#f0f4ff', background: '#0d1424' }}>{s}</option>
                    ))}
                  </select>
                </div>

                {/* Assignee */}
                <div>
                  <label className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-1.5">Assignee</label>
                  <input
                    type="text"
                    value={item.assignee}
                    placeholder={finding.owner}
                    onChange={e => dispatch({
                      type: 'UPDATE_ACTION_PLAN',
                      findingId: item.findingId,
                      patch: { assignee: e.target.value }
                    })}
                    className="w-full bg-[#0a1020] border border-[#1c2d47] rounded-[3px] text-[11px] text-[#f0f4ff] placeholder:text-[#2d4268] px-2 py-1.5 outline-none hover:border-[#243552] focus:border-[#2563eb] transition-colors"
                  />
                </div>

                {/* Due date */}
                <div>
                  <label className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-1.5">Due Date</label>
                  <input
                    type="date"
                    value={item.dueDate}
                    onChange={e => dispatch({
                      type: 'UPDATE_ACTION_PLAN',
                      findingId: item.findingId,
                      patch: { dueDate: e.target.value }
                    })}
                    className="w-full bg-[#0a1020] border border-[#1c2d47] rounded-[3px] text-[11px] text-[#8fa3c8] px-2 py-1.5 outline-none hover:border-[#243552] focus:border-[#2563eb] transition-colors"
                  />
                </div>

                {/* Finding meta */}
                <div>
                  <label className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-1.5">Timeline</label>
                  <span className={cn('text-[11px] font-semibold',
                    finding.timeline.includes('0–30') ? 'text-[#ef4444]' :
                    finding.timeline.includes('30–90') ? 'text-[#f97316]' : 'text-[#f59e0b]'
                  )}>
                    {finding.timeline}
                  </span>
                </div>

                {/* Notes — spans 2 cols */}
                <div className="col-span-2 md:col-span-4">
                  <label className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-1.5">Notes</label>
                  <textarea
                    value={item.notes}
                    onChange={e => dispatch({
                      type: 'UPDATE_ACTION_PLAN',
                      findingId: item.findingId,
                      patch: { notes: e.target.value }
                    })}
                    placeholder="Add notes, context, or progress updates…"
                    rows={2}
                    className="w-full bg-[#0a1020] border border-[#1c2d47] rounded-[3px] text-[11px] text-[#f0f4ff] placeholder:text-[#2d4268] px-2 py-1.5 outline-none hover:border-[#243552] focus:border-[#2563eb] transition-colors resize-none"
                  />
                </div>
              </div>

              {/* Mitigation steps preview */}
              {finding.mitigationSteps.length > 0 && (
                <div className="px-5 pb-4">
                  <p className="font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-2">Mitigation Steps</p>
                  <ol className="space-y-1">
                    {finding.mitigationSteps.slice(0, 3).map((step, i) => (
                      <li key={i} className="flex gap-2 text-[10px] text-[#8fa3c8]">
                        <span className="font-mono text-[9px] text-[#4f6a96] flex-shrink-0">{i + 1}.</span>
                        <span className="truncate">{step}</span>
                      </li>
                    ))}
                    {finding.mitigationSteps.length > 3 && (
                      <li className="text-[10px] text-[#4f6a96]">+{finding.mitigationSteps.length - 3} more steps</li>
                    )}
                  </ol>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
