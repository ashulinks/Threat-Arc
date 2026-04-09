import { useMemo } from 'react'
import { useDashboard, useDispatch } from '../../../store/DashboardStore'
import { getFindingById, REPORT } from '../../../lib/data'
import { SeverityBadge, PriorityBadge, FindingIdBadge, SectionHeading, StatusBadge } from '../Primitives'
import { cn } from '../../../lib/utils'
import type { ActionPlanItem, Priority, Severity } from '../../../types'

const STATUS_OPTIONS: ActionPlanItem['status'][] = ['Open', 'In Progress', 'Complete', 'Deferred']

const PRIORITY_ORDER: Record<Priority, number> = { P0: 0, P1: 1, P2: 2 }
const SEVERITY_ORDER: Record<Severity, number>  = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, OK: 4 }

const STATUS_GROUPS: { status: ActionPlanItem['status']; label: string; dot: string }[] = [
  { status: 'Open',        label: 'Open',        dot: 'bg-[#ef4444]' },
  { status: 'In Progress', label: 'In Progress',  dot: 'bg-[#3b82f6]' },
  { status: 'Complete',    label: 'Complete',     dot: 'bg-[#22c55e]' },
  { status: 'Deferred',    label: 'Deferred',     dot: 'bg-tv-text-muted' },
]

const STATUS_COLOR: Record<ActionPlanItem['status'], string> = {
  'Open':        '#ef4444',
  'In Progress': '#3b82f6',
  'Complete':    '#22c55e',
  'Deferred':    'var(--tv-text-muted)',
}

const TIMELINE_CLS: Record<string, string> = {
  '0–30 days':   'text-[#ef4444] bg-tv-sev-crit-bg border-[#7f1d1d]',
  '30–90 days':  'text-[#f97316] bg-tv-sev-high-bg border-[#7c2d12]',
  '90–180 days': 'text-[#f59e0b] bg-tv-sev-med-bg border-[#78350f]',
}

export function ActionPlanSection() {
  const { actionPlan } = useDashboard()
  const dispatch = useDispatch()

  const sortedItems = useMemo(() => {
    return Object.values(actionPlan).sort((a, b) => {
      const fa = getFindingById(a.findingId)
      const fb = getFindingById(b.findingId)
      if (!fa || !fb) return 0
      const priDiff = PRIORITY_ORDER[fa.priority] - PRIORITY_ORDER[fb.priority]
      if (priDiff !== 0) return priDiff
      return SEVERITY_ORDER[fa.severity] - SEVERITY_ORDER[fb.severity]
    })
  }, [actionPlan])

  const counts = {
    total:      sortedItems.length,
    open:       sortedItems.filter(i => i.status === 'Open').length,
    inProgress: sortedItems.filter(i => i.status === 'In Progress').length,
    complete:   sortedItems.filter(i => i.status === 'Complete').length,
    deferred:   sortedItems.filter(i => i.status === 'Deferred').length,
  }

  function handleExport() {
    const lines = sortedItems.map(item => {
      const f = getFindingById(item.findingId)
      return [
        `${item.findingId}: ${f?.title ?? ''}`,
        `  Priority: ${f?.priority ?? '—'}  Severity: ${f?.severity ?? '—'}  Score: ${f?.score ?? '—'}`,
        `  Status: ${item.status}`,
        `  Assignee: ${item.assignee || f?.owner || '—'}`,
        `  Due: ${item.dueDate || '—'}`,
        `  Timeline: ${f?.timeline ?? '—'}`,
        `  Tactic: ${f?.tactic ?? '—'}  Technique: ${f?.technique ?? '—'}`,
        `  Notes: ${item.notes || '—'}`,
        ...(f?.mitigationSteps ?? []).map((s, i) => `  Step ${i + 1}: ${s}`),
      ].join('\n')
    })
    const blob = new Blob([lines.join('\n\n')], { type: 'text/plain' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = 'AIOP_Action_Plan.txt'; a.click()
    URL.revokeObjectURL(url)
  }

  function getLinkedRecs(finding: ReturnType<typeof getFindingById>) {
    if (!finding) return []
    return REPORT.recommendations.filter(r => finding.linkedRecommendations.includes(r.id))
  }

  return (
    <section id="section-action-plan" className="mb-10">
      <SectionHeading
        number={11}
        title="Action Plan"
        subtitle="Curated remediation tracker — sorted by priority · add findings via '+ Plan' in any section"
      />

      {/* Status summary strip */}
      <div className="bg-tv-bg-base border border-tv-border rounded-md mb-5 overflow-hidden">
        <div className="grid grid-cols-5 divide-x divide-tv-border">
          {[
            { label: 'Total',       value: counts.total,      color: 'var(--tv-text-primary)' },
            { label: 'Open',        value: counts.open,       color: '#ef4444' },
            { label: 'In Progress', value: counts.inProgress, color: '#3b82f6' },
            { label: 'Complete',    value: counts.complete,   color: '#22c55e' },
            { label: 'Deferred',    value: counts.deferred,   color: 'var(--tv-text-muted)' },
          ].map(stat => (
            <div key={stat.label} className="px-5 py-4 flex flex-col">
              <p className="font-bold text-[22px] leading-none mb-1" style={{ color: stat.color }}>{stat.value}</p>
              <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">{stat.label}</p>
            </div>
          ))}
        </div>
        {/* Progress bar */}
        {counts.total > 0 && (
          <div className="flex h-[3px]">
            <div className="bg-[#ef4444] transition-all" style={{ width: `${(counts.open / counts.total) * 100}%` }} />
            <div className="bg-[#3b82f6] transition-all" style={{ width: `${(counts.inProgress / counts.total) * 100}%` }} />
            <div className="bg-[#22c55e] transition-all" style={{ width: `${(counts.complete / counts.total) * 100}%` }} />
            <div className="bg-tv-text-muted transition-all" style={{ width: `${(counts.deferred / counts.total) * 100}%` }} />
          </div>
        )}
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-[11px] text-tv-text-muted">
          {sortedItems.length === 0
            ? 'No items yet — add findings from the Findings table, MITRE Map, or finding detail modals'
            : `${sortedItems.length} item${sortedItems.length !== 1 ? 's' : ''} · sorted by priority then severity`}
        </p>
        <div className="flex gap-2">
          {sortedItems.length > 0 && (
            <>
              <button
                onClick={handleExport}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-tv-sev-low-bg border border-[#14532d] text-[#22c55e] rounded-[3px] text-[9px] font-semibold hover:bg-tv-sev-low-bg transition-colors"
              >
                ↓ Export Plan
              </button>
              <button
                onClick={() => dispatch({ type: 'CLEAR_ACTION_PLAN' })}
                className="px-3 py-1.5 bg-tv-sev-crit-bg border border-[#7f1d1d] text-[#ef4444] rounded-[3px] text-[9px] font-semibold hover:bg-tv-sev-crit-bg transition-colors"
              >
                Clear All
              </button>
            </>
          )}
        </div>
      </div>

      {/* Empty state */}
      {sortedItems.length === 0 && (
        <div className="bg-tv-bg-base border border-tv-border rounded-md py-16 text-center">
          <p className="text-[32px] mb-3 text-tv-border-med">☑</p>
          <p className="text-[13px] font-medium text-tv-text-muted mb-1">No items in your Action Plan yet</p>
          <p className="text-[11px] text-tv-text-subtle">Browse the findings table and click '+ Plan' on any issue</p>
          <button
            onClick={() => document.getElementById('section-findings')?.scrollIntoView({ behavior: 'smooth' })}
            className="mt-4 text-[11px] text-[#3b82f6] hover:text-tv-accent-text transition-colors"
          >
            Go to Findings →
          </button>
        </div>
      )}

      {/* Grouped items by status */}
      {sortedItems.length > 0 && (
        <div className="space-y-6">
          {STATUS_GROUPS.map(group => {
            const groupItems = sortedItems.filter(i => i.status === group.status)
            if (groupItems.length === 0) return null
            return (
              <div key={group.status}>
                {/* Group header */}
                <div className="flex items-center gap-2 mb-3">
                  <div className={cn('w-1.5 h-1.5 rounded-full', group.dot)} />
                  <span className="font-mono text-[9px] text-tv-text-muted uppercase tracking-widest">{group.label}</span>
                  <span className="font-mono text-[9px] text-tv-text-subtle">({groupItems.length})</span>
                  <div className="flex-1 h-px bg-tv-border" />
                </div>

                <div className="space-y-3">
                  {groupItems.map(item => {
                    const finding = getFindingById(item.findingId)
                    if (!finding) return null
                    const linkedRecs = getLinkedRecs(finding)
                    const tlCls = TIMELINE_CLS[finding.timeline] ?? 'text-tv-text-secondary bg-tv-bg-raised border-tv-border'

                    return (
                      <div
                        key={item.findingId}
                        className="bg-tv-bg-base border border-tv-border rounded-md overflow-hidden"
                        style={{ borderLeft: `3px solid ${finding.severity === 'CRITICAL' ? '#dc2626' : finding.severity === 'HIGH' ? '#ea580c' : finding.severity === 'MEDIUM' ? '#d97706' : '#16a34a'}` }}
                      >
                        {/* Card header */}
                        <div className="px-4 py-3 border-b border-tv-border flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            {/* Badges row */}
                            <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                              <FindingIdBadge
                                id={finding.id}
                                onClick={() => dispatch({ type: 'SELECT_FINDING', id: finding.id })}
                              />
                              <SeverityBadge severity={finding.severity} size="sm" />
                              <PriorityBadge priority={finding.priority} />
                            </div>
                            {/* Title */}
                            <p className="text-[12px] font-semibold text-tv-text-primary leading-snug">{finding.title}</p>
                            {/* Context row: tactic | technique | owner | timeline */}
                            <div className="flex items-center gap-2 flex-wrap mt-1.5">
                              <span className="text-[8px] text-tv-text-muted bg-tv-bg-raised border border-tv-border rounded-[2px] px-1.5 py-0.5 font-mono">
                                {finding.tactic}
                              </span>
                              <span className="text-[8px] text-[#3b82f6] bg-tv-accent-bg border border-tv-accent rounded-[2px] px-1.5 py-0.5 font-mono">
                                {finding.technique}
                              </span>
                              <span className="text-[8px] text-tv-text-secondary bg-tv-accent-bg border border-tv-border rounded-[2px] px-1.5 py-0.5">
                                {finding.owner}
                              </span>
                              <span className={cn('text-[8px] font-bold font-mono border rounded-[2px] px-1.5 py-0.5', tlCls)}>
                                {finding.timeline}
                              </span>
                              <span className="text-[8px] text-tv-text-muted">Score: <span className="text-tv-text-primary font-bold">{finding.score}/25</span></span>
                            </div>
                          </div>
                          <button
                            onClick={() => dispatch({ type: 'TOGGLE_ACTION_PLAN', findingId: item.findingId })}
                            className="text-tv-text-muted hover:text-[#ef4444] transition-colors text-[11px] flex-shrink-0 mt-0.5"
                            title="Remove from plan"
                          >
                            ✕
                          </button>
                        </div>

                        {/* Editable fields */}
                        <div className="px-4 py-3 grid grid-cols-2 md:grid-cols-4 gap-3 border-b border-tv-border">
                          {/* Status */}
                          <div>
                            <label className="block font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">Status</label>
                            <select
                              value={item.status}
                              onChange={e => dispatch({
                                type: 'UPDATE_ACTION_PLAN',
                                findingId: item.findingId,
                                patch: { status: e.target.value as ActionPlanItem['status'] }
                              })}
                              className="w-full bg-tv-bg-base border border-tv-border rounded-[3px] text-[10px] px-2 py-1 outline-none hover:border-tv-border-med transition-colors"
                              style={{ color: STATUS_COLOR[item.status] }}
                            >
                              {STATUS_OPTIONS.map(s => (
                                <option key={s} value={s} style={{ color: 'var(--tv-text-primary)', background: 'var(--tv-bg-panel)' }}>{s}</option>
                              ))}
                            </select>
                          </div>

                          {/* Assignee */}
                          <div>
                            <label className="block font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">Assignee</label>
                            <input
                              type="text"
                              value={item.assignee}
                              placeholder={finding.owner}
                              onChange={e => dispatch({
                                type: 'UPDATE_ACTION_PLAN',
                                findingId: item.findingId,
                                patch: { assignee: e.target.value }
                              })}
                              className="w-full bg-tv-bg-base border border-tv-border rounded-[3px] text-[10px] text-tv-text-primary placeholder:text-tv-text-subtle px-2 py-1 outline-none hover:border-tv-border-med focus:border-[#2563eb] transition-colors"
                            />
                          </div>

                          {/* Due date */}
                          <div>
                            <label className="block font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">Due Date</label>
                            <input
                              type="date"
                              value={item.dueDate}
                              onChange={e => dispatch({
                                type: 'UPDATE_ACTION_PLAN',
                                findingId: item.findingId,
                                patch: { dueDate: e.target.value }
                              })}
                              className="w-full bg-tv-bg-base border border-tv-border rounded-[3px] text-[10px] text-tv-text-secondary px-2 py-1 outline-none hover:border-tv-border-med focus:border-[#2563eb] transition-colors"
                            />
                          </div>

                          {/* Linked recs */}
                          <div>
                            <label className="block font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">Linked Rec</label>
                            {linkedRecs.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {linkedRecs.map(r => (
                                  <button
                                    key={r.id}
                                    onClick={() => dispatch({ type: 'SET_REC_TAB', priority: r.priority })}
                                    className="font-mono text-[8px] text-[#3b82f6] bg-tv-accent-bg border border-tv-accent rounded-[2px] px-1.5 py-0.5 hover:bg-tv-accent-hover transition-colors"
                                    title={r.title}
                                  >
                                    {r.id}
                                  </button>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[9px] text-tv-text-subtle">None mapped</span>
                            )}
                          </div>

                          {/* Notes */}
                          <div className="col-span-2 md:col-span-4">
                            <label className="block font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-1">Notes</label>
                            <textarea
                              value={item.notes}
                              onChange={e => dispatch({
                                type: 'UPDATE_ACTION_PLAN',
                                findingId: item.findingId,
                                patch: { notes: e.target.value }
                              })}
                              placeholder="Add notes, progress updates, or blockers…"
                              rows={2}
                              className="w-full bg-tv-bg-base border border-tv-border rounded-[3px] text-[10px] text-tv-text-primary placeholder:text-tv-text-subtle px-2 py-1.5 outline-none hover:border-tv-border-med focus:border-[#2563eb] transition-colors resize-none"
                            />
                          </div>
                        </div>

                        {/* Mitigation steps — all shown */}
                        {finding.mitigationSteps.length > 0 && (
                          <div className="px-4 py-3">
                            <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-2">
                              Mitigation Steps <span className="normal-case text-tv-text-subtle">({finding.mitigationSteps.length} total)</span>
                            </p>
                            <ol className="space-y-1.5">
                              {finding.mitigationSteps.map((step, i) => (
                                <li key={i} className="flex gap-2.5 text-[10px] text-tv-text-secondary">
                                  <span className="font-mono text-[8px] text-tv-text-muted flex-shrink-0 w-4 text-right mt-0.5">{i + 1}.</span>
                                  <span className="leading-snug">{step}</span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
