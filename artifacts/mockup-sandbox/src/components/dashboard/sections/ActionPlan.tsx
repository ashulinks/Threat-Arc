import { useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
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

// ── Panel counts helper (shared logic) ────────────────────────────────────────
function useActionPlanData() {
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

  function handleExportXLSX() {
    const rows = sortedItems.map(item => {
      const f = getFindingById(item.findingId)
      return {
        'Finding ID':       item.findingId,
        'Title':            f?.title ?? '',
        'Severity':         f?.severity ?? '',
        'Priority':         f?.priority ?? '',
        'Risk Score':       f?.score ?? '',
        'Status':           item.status,
        'Assignee':         item.assignee || f?.owner || '',
        'Due Date':         item.dueDate || '',
        'Timeline':         f?.timeline ?? '',
        'Tactic':           f?.tactic ?? '',
        'Technique':        f?.technique ?? '',
        'Owner':            f?.owner ?? '',
        'Notes':            item.notes || '',
        'Mitigation Steps': (f?.mitigationSteps ?? []).join(' | '),
      }
    })
    const ws = XLSX.utils.json_to_sheet(rows)
    // Column widths
    ws['!cols'] = [
      { wch: 12 }, { wch: 48 }, { wch: 10 }, { wch: 10 }, { wch: 10 },
      { wch: 14 }, { wch: 20 }, { wch: 12 }, { wch: 14 },
      { wch: 22 }, { wch: 28 }, { wch: 20 }, { wch: 30 }, { wch: 60 },
    ]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Action Plan')
    XLSX.writeFile(wb, 'AIOP_Action_Plan.xlsx')
  }

  function handleExportPDF() {
    const css = Array.from(document.styleSheets)
      .flatMap(s => { try { return Array.from(s.cssRules).map(r => r.cssText) } catch { return [] } })
      .join('\n')
    const dark = document.documentElement.classList.contains('dark')

    const rows = sortedItems.map(item => {
      const f = getFindingById(item.findingId)
      const sevColor = f?.severity === 'CRITICAL' ? '#dc2626' : f?.severity === 'HIGH' ? '#ea580c' : f?.severity === 'MEDIUM' ? '#d97706' : '#16a34a'
      return `
        <div style="border:1px solid #e2e8f0;border-left:4px solid ${sevColor};border-radius:4px;padding:14px 16px;margin-bottom:12px;break-inside:avoid">
          <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">
            <span style="font-family:monospace;font-size:10px;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:2px;padding:2px 6px">${item.findingId}</span>
            <span style="font-family:monospace;font-size:10px;font-weight:bold;color:${sevColor}">${f?.severity}</span>
            <span style="font-family:monospace;font-size:10px;color:#64748b">${f?.priority} · ${f?.timeline}</span>
            <span style="font-family:monospace;font-size:10px;color:#64748b;margin-left:auto">Status: <b>${item.status}</b></span>
          </div>
          <p style="font-size:13px;font-weight:700;color:#0f172a;margin:0 0 4px">${f?.title}</p>
          <p style="font-size:10px;color:#64748b;margin:0 0 6px">${f?.tactic} · ${f?.technique} · Score: ${f?.score}/25</p>
          ${item.assignee ? `<p style="font-size:10px;color:#475569;margin:0 0 4px"><b>Assignee:</b> ${item.assignee}${item.dueDate ? `  <b>Due:</b> ${item.dueDate}` : ''}</p>` : ''}
          ${item.notes ? `<p style="font-size:10px;color:#475569;margin:0 0 4px"><b>Notes:</b> ${item.notes}</p>` : ''}
          ${f?.mitigationSteps?.length ? `<ol style="margin:6px 0 0;padding-left:18px">${f.mitigationSteps.map(s => `<li style="font-size:10px;color:#475569;margin-bottom:2px">${s}</li>`).join('')}</ol>` : ''}
        </div>`
    }).join('')

    const win = window.open('', '_blank', 'width=1000,height=900')
    if (!win) { alert('Allow pop-ups to export PDF.'); return }
    win.document.write(`<!DOCTYPE html><html class="${dark ? 'dark' : ''}">
<head><meta charset="utf-8"><title>AIOP Action Plan</title>
<style>${css}
*{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
html,body{margin:0;padding:24px 32px;font-family:system-ui,sans-serif;background:#f8fafc;color:#0f172a}
@page{margin:1.5cm;size:A4 portrait}
</style></head>
<body>
<div style="margin-bottom:20px;padding-bottom:14px;border-bottom:2px solid #dc2626">
  <p style="font-family:monospace;font-size:10px;color:#94a3b8;margin:0 0 2px;text-transform:uppercase;letter-spacing:.1em">THREAT ARC · Confidential</p>
  <h1 style="font-size:20px;font-weight:900;margin:0 0 4px;color:#0f172a">Action Plan</h1>
  <p style="font-size:11px;color:#64748b;margin:0">${sortedItems.length} item${sortedItems.length !== 1 ? 's' : ''} · Generated ${new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</p>
</div>
${rows}
</body></html>`)
    win.document.close()
    win.focus()
    setTimeout(() => { win.print(); win.close() }, 600)
  }

  function getLinkedRecs(finding: ReturnType<typeof getFindingById>) {
    if (!finding) return []
    return REPORT.recommendations.filter(r => finding.linkedRecommendations.includes(r.id))
  }

  return { sortedItems, counts, handleExportXLSX, handleExportPDF, getLinkedRecs, dispatch }
}

// ── Right-side slide panel ────────────────────────────────────────────────────
export function ActionPlanPanel() {
  const { actionPlanPanelOpen } = useDashboard()
  const { sortedItems, counts, handleExportXLSX, handleExportPDF, getLinkedRecs, dispatch } = useActionPlanData()
  const [expandedId, setExpandedId] = useState<string | null>(null)

  return (
    <div
      className={cn(
        'fixed right-0 top-12 bottom-0 z-[195] flex flex-col',
        'bg-tv-bg-panel border-l border-tv-border shadow-2xl',
        'transition-transform duration-300 ease-in-out',
        actionPlanPanelOpen ? 'translate-x-0' : 'translate-x-full'
      )}
      style={{ width: 380 }}
    >
      {/* Panel header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-tv-border bg-tv-bg-panel shrink-0">
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <span className="text-[13px] font-bold text-tv-text-primary">Action Plan</span>
          {counts.total > 0 && (
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#2563eb] text-white text-[9px] font-bold">
              {counts.total}
            </span>
          )}
        </div>
        <button
          onClick={() => dispatch({ type: 'CLOSE_ACTION_PLAN_PANEL' })}
          className="text-tv-text-muted hover:text-tv-text-primary transition-colors text-[14px] leading-none"
        >
          ✕
        </button>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-5 divide-x divide-tv-border border-b border-tv-border shrink-0">
        {[
          { label: 'Total',    value: counts.total,      color: 'var(--tv-text-primary)' },
          { label: 'Open',     value: counts.open,       color: '#ef4444' },
          { label: 'In Prog',  value: counts.inProgress, color: '#3b82f6' },
          { label: 'Done',     value: counts.complete,   color: '#22c55e' },
          { label: 'Deferred', value: counts.deferred,   color: 'var(--tv-text-muted)' },
        ].map(stat => (
          <div key={stat.label} className="px-2 py-2.5 flex flex-col items-center">
            <p className="font-bold text-[16px] leading-none mb-0.5" style={{ color: stat.color }}>{stat.value}</p>
            <p className="font-mono text-[7px] text-tv-text-muted uppercase tracking-wide text-center">{stat.label}</p>
          </div>
        ))}
      </div>
      {counts.total > 0 && (
        <div className="flex h-[3px] shrink-0">
          <div className="bg-[#ef4444]" style={{ width: `${(counts.open / counts.total) * 100}%` }} />
          <div className="bg-[#3b82f6]" style={{ width: `${(counts.inProgress / counts.total) * 100}%` }} />
          <div className="bg-[#22c55e]" style={{ width: `${(counts.complete / counts.total) * 100}%` }} />
          <div className="bg-tv-text-muted" style={{ width: `${(counts.deferred / counts.total) * 100}%` }} />
        </div>
      )}

      {/* Actions bar */}
      {sortedItems.length > 0 && (
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-tv-border shrink-0">
          {/* Export dropdown */}
          <div className="relative group flex-1">
            <button className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-[#f0fdf4] border border-[#bbf7d0] text-[#15803d] rounded-[3px] text-[9px] font-semibold hover:bg-[#dcfce7] transition-colors">
              ↓ Export ▾
            </button>
            <div className="absolute bottom-full left-0 mb-1 hidden group-hover:flex flex-col w-full bg-tv-bg-panel border border-tv-border rounded shadow-xl z-50 overflow-hidden">
              <button
                onClick={handleExportXLSX}
                className="px-3 py-2 text-[10px] text-left text-tv-text-secondary hover:bg-tv-bg-hover transition-colors flex items-center gap-2"
              >
                <span className="font-mono text-[8px] text-[#15803d] bg-[#f0fdf4] border border-[#bbf7d0] rounded-[2px] px-1 py-0.5">.xlsx</span>
                Excel Spreadsheet
              </button>
              <button
                onClick={handleExportPDF}
                className="px-3 py-2 text-[10px] text-left text-tv-text-secondary hover:bg-tv-bg-hover transition-colors flex items-center gap-2 border-t border-tv-border"
              >
                <span className="font-mono text-[8px] text-[#dc2626] bg-[#fef2f2] border border-[#fca5a5] rounded-[2px] px-1 py-0.5">.pdf</span>
                Print / PDF
              </button>
            </div>
          </div>
          <button
            onClick={() => dispatch({ type: 'CLEAR_ACTION_PLAN' })}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-tv-sev-crit-bg border border-[#7f1d1d] text-[#ef4444] rounded-[3px] text-[9px] font-semibold hover:opacity-80 transition-colors"
          >
            × Clear All
          </button>
        </div>
      )}

      {/* Scrollable items */}
      <div className="flex-1 overflow-y-auto">
        {sortedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-6 text-center">
            <div className="text-[40px] text-tv-border-med mb-3">☑</div>
            <p className="text-[13px] font-medium text-tv-text-muted mb-1">No items yet</p>
            <p className="text-[11px] text-tv-text-subtle mb-4">Click '+ Plan' on any finding to add it here</p>
            <button
              onClick={() => {
                dispatch({ type: 'CLOSE_ACTION_PLAN_PANEL' })
                setTimeout(() => document.getElementById('section-findings')?.scrollIntoView({ behavior: 'smooth' }), 350)
              }}
              className="text-[11px] text-[#3b82f6] hover:text-[#1d4ed8] transition-colors"
            >
              Go to Findings →
            </button>
          </div>
        ) : (
          <div className="divide-y divide-tv-border">
            {STATUS_GROUPS.map(group => {
              const groupItems = sortedItems.filter(i => i.status === group.status)
              if (groupItems.length === 0) return null
              return (
                <div key={group.status}>
                  <div className="flex items-center gap-2 px-4 py-2 bg-tv-bg-deep">
                    <div className={cn('w-1.5 h-1.5 rounded-full shrink-0', group.dot)} />
                    <span className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest">{group.label}</span>
                    <span className="font-mono text-[8px] text-tv-text-subtle">({groupItems.length})</span>
                  </div>
                  {groupItems.map(item => {
                    const finding = getFindingById(item.findingId)
                    if (!finding) return null
                    const linkedRecs = getLinkedRecs(finding)
                    const tlCls = TIMELINE_CLS[finding.timeline] ?? 'text-tv-text-secondary bg-tv-bg-raised border-tv-border'
                    const isExpanded = expandedId === item.findingId

                    return (
                      <div
                        key={item.findingId}
                        className="border-b border-tv-border last:border-b-0"
                        style={{ borderLeft: `3px solid ${finding.severity === 'CRITICAL' ? '#dc2626' : finding.severity === 'HIGH' ? '#ea580c' : finding.severity === 'MEDIUM' ? '#d97706' : '#16a34a'}` }}
                      >
                        {/* Compact header row */}
                        <div
                          className="px-3 py-2.5 flex items-start gap-2 cursor-pointer hover:bg-tv-bg-hover transition-colors"
                          onClick={() => setExpandedId(isExpanded ? null : item.findingId)}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap mb-1">
                              <span onClick={e => e.stopPropagation()}>
                                <FindingIdBadge id={finding.id} onClick={() => dispatch({ type: 'SELECT_FINDING', id: finding.id })} />
                              </span>
                              <SeverityBadge severity={finding.severity} size="sm" />
                              <PriorityBadge priority={finding.priority} />
                              <span className={cn('text-[7px] font-bold font-mono border rounded-[2px] px-1 py-0.5', tlCls)}>{finding.timeline}</span>
                            </div>
                            <p className="text-[11px] font-semibold text-tv-text-primary leading-snug line-clamp-2">{finding.title}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={e => { e.stopPropagation(); dispatch({ type: 'TOGGLE_ACTION_PLAN', findingId: item.findingId }) }}
                              className="text-tv-text-muted hover:text-[#ef4444] transition-colors text-[10px] p-0.5"
                              title="Remove"
                            >✕</button>
                            <span className="text-tv-text-muted text-[9px]">{isExpanded ? '▲' : '▼'}</span>
                          </div>
                        </div>

                        {/* Expanded detail */}
                        {isExpanded && (
                          <div className="px-3 pb-3 space-y-2.5 bg-tv-bg-deep border-t border-tv-border">
                            <div className="grid grid-cols-2 gap-2 pt-2.5">
                              {/* Status */}
                              <div>
                                <label className="block font-mono text-[7px] text-tv-text-muted uppercase tracking-widest mb-1">Status</label>
                                <select
                                  value={item.status}
                                  onChange={e => dispatch({ type: 'UPDATE_ACTION_PLAN', findingId: item.findingId, patch: { status: e.target.value as ActionPlanItem['status'] } })}
                                  className="w-full bg-tv-bg-base border border-tv-border rounded-[3px] text-[9px] px-2 py-1 outline-none"
                                  style={{ color: STATUS_COLOR[item.status] }}
                                >
                                  {STATUS_OPTIONS.map(s => (
                                    <option key={s} value={s} style={{ color: 'var(--tv-text-primary)', background: 'var(--tv-bg-panel)' }}>{s}</option>
                                  ))}
                                </select>
                              </div>
                              {/* Assignee */}
                              <div>
                                <label className="block font-mono text-[7px] text-tv-text-muted uppercase tracking-widest mb-1">Assignee</label>
                                <input
                                  type="text"
                                  value={item.assignee}
                                  placeholder={finding.owner}
                                  onChange={e => dispatch({ type: 'UPDATE_ACTION_PLAN', findingId: item.findingId, patch: { assignee: e.target.value } })}
                                  className="w-full bg-tv-bg-base border border-tv-border rounded-[3px] text-[9px] text-tv-text-primary placeholder:text-tv-text-subtle px-2 py-1 outline-none focus:border-[#2563eb]"
                                />
                              </div>
                              {/* Due date */}
                              <div>
                                <label className="block font-mono text-[7px] text-tv-text-muted uppercase tracking-widest mb-1">Due Date</label>
                                <input
                                  type="date"
                                  value={item.dueDate}
                                  onChange={e => dispatch({ type: 'UPDATE_ACTION_PLAN', findingId: item.findingId, patch: { dueDate: e.target.value } })}
                                  className="w-full bg-tv-bg-base border border-tv-border rounded-[3px] text-[9px] text-tv-text-secondary px-2 py-1 outline-none focus:border-[#2563eb]"
                                />
                              </div>
                              {/* Linked rec */}
                              <div>
                                <label className="block font-mono text-[7px] text-tv-text-muted uppercase tracking-widest mb-1">Linked Rec</label>
                                {linkedRecs.length > 0 ? (
                                  <div className="flex flex-wrap gap-1">
                                    {linkedRecs.map(r => (
                                      <button key={r.id} onClick={() => dispatch({ type: 'SET_REC_TAB', priority: r.priority })} className="font-mono text-[7px] text-[#3b82f6] bg-tv-accent-bg border border-tv-accent rounded-[2px] px-1 py-0.5 hover:bg-tv-accent-hover">{r.id}</button>
                                    ))}
                                  </div>
                                ) : <span className="text-[8px] text-tv-text-subtle">None</span>}
                              </div>
                            </div>
                            {/* Notes */}
                            <div>
                              <label className="block font-mono text-[7px] text-tv-text-muted uppercase tracking-widest mb-1">Notes</label>
                              <textarea
                                value={item.notes}
                                onChange={e => dispatch({ type: 'UPDATE_ACTION_PLAN', findingId: item.findingId, patch: { notes: e.target.value } })}
                                placeholder="Add notes, blockers…"
                                rows={2}
                                className="w-full bg-tv-bg-base border border-tv-border rounded-[3px] text-[9px] text-tv-text-primary placeholder:text-tv-text-subtle px-2 py-1.5 outline-none focus:border-[#2563eb] resize-none"
                              />
                            </div>
                            {/* Mitigation steps */}
                            {finding.mitigationSteps.length > 0 && (
                              <div>
                                <p className="font-mono text-[7px] text-tv-text-muted uppercase tracking-widest mb-1.5">Mitigation Steps</p>
                                <ol className="space-y-1">
                                  {finding.mitigationSteps.map((step, i) => (
                                    <li key={i} className="flex gap-2 text-[9px] text-tv-text-secondary">
                                      <span className="font-mono text-[7px] text-tv-text-muted flex-shrink-0 w-3.5 text-right mt-px">{i + 1}.</span>
                                      <span className="leading-snug">{step}</span>
                                    </li>
                                  ))}
                                </ol>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Footer hint */}
      <div className="px-4 py-2.5 border-t border-tv-border bg-tv-bg-deep shrink-0">
        <p className="font-mono text-[8px] text-tv-text-subtle">
          Generated · {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
        </p>
      </div>
    </div>
  )
}

// ── Inline full-page section (kept for scroll anchor) ─────────────────────────
export function ActionPlanSection() {
  const { sortedItems, counts, handleExportXLSX, handleExportPDF, getLinkedRecs, dispatch } = useActionPlanData()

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
              {/* Export dropdown */}
              <div className="relative group">
                <button className="flex items-center gap-1.5 px-3 py-1.5 bg-tv-sev-low-bg border border-[#14532d] text-[#22c55e] rounded-[3px] text-[9px] font-semibold hover:opacity-80 transition-colors">
                  ↓ Export ▾
                </button>
                <div className="absolute bottom-full right-0 mb-1 hidden group-hover:flex flex-col min-w-[160px] bg-tv-bg-panel border border-tv-border rounded shadow-xl z-50 overflow-hidden">
                  <button
                    onClick={handleExportXLSX}
                    className="px-3 py-2 text-[10px] text-left text-tv-text-secondary hover:bg-tv-bg-hover transition-colors flex items-center gap-2"
                  >
                    <span className="font-mono text-[8px] text-[#15803d] bg-[#f0fdf4] border border-[#bbf7d0] rounded-[2px] px-1 py-0.5">.xlsx</span>
                    Excel Spreadsheet
                  </button>
                  <button
                    onClick={handleExportPDF}
                    className="px-3 py-2 text-[10px] text-left text-tv-text-secondary hover:bg-tv-bg-hover transition-colors flex items-center gap-2 border-t border-tv-border"
                  >
                    <span className="font-mono text-[8px] text-[#dc2626] bg-[#fef2f2] border border-[#fca5a5] rounded-[2px] px-1 py-0.5">.pdf</span>
                    Print / PDF
                  </button>
                </div>
              </div>
              <button
                onClick={() => dispatch({ type: 'CLEAR_ACTION_PLAN' })}
                className="px-3 py-1.5 bg-tv-sev-crit-bg border border-[#7f1d1d] text-[#ef4444] rounded-[3px] text-[9px] font-semibold hover:opacity-80 transition-colors"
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
