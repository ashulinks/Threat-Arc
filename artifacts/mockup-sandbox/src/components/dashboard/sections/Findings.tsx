import { useMemo, useState } from 'react'
import { REPORT, getDistinctOwners, getDistinctTactics, getKPIValue } from '../../../lib/data'
import { applyFindingFilters, sortFindings } from '../../../lib/filters'
import { useDashboard, useDispatch } from '../../../store/DashboardStore'
import { SeverityBadge, PriorityBadge, FindingIdBadge, TechniqueBadge, SectionHeading } from '../Primitives'
import { getSeverityTokens, timelineToSeverity } from '../../../lib/severity'
import { cn } from '../../../lib/utils'
import type { SortField, Priority, Severity } from '../../../types'

const TIMELINE_STYLES: Record<string, string> = {
  '0–30 days':   'text-[#ef4444] bg-tv-sev-crit-bg border-[#7f1d1d]',
  '30–90 days':  'text-[#f97316] bg-tv-sev-high-bg border-[#7c2d12]',
  '90–180 days': 'text-[#f59e0b] bg-tv-sev-med-bg border-[#78350f]',
}

function TimelineChip({ timeline }: { timeline: string }) {
  const cls = TIMELINE_STYLES[timeline] ?? 'text-tv-text-secondary bg-tv-bg-raised border-tv-border'
  return (
    <span className={cn('inline-flex items-center font-mono text-[8px] font-bold px-1.5 py-0.5 rounded-[2px] border whitespace-nowrap', cls)}>
      {timeline}
    </span>
  )
}

function OwnerChip({ owner, onClick }: { owner: string; onClick?: () => void }) {
  const abbr = owner.split(' ').map(w => w[0]).join('').slice(0, 4).toUpperCase()
  return (
    <button
      onClick={onClick}
      title={`Filter by: ${owner}`}
      className="inline-flex items-center gap-1 bg-tv-accent-bg border border-tv-border rounded-[3px] px-1.5 py-0.5 hover:border-[#2563eb] hover:bg-tv-accent-hover transition-all group"
    >
      <span className="font-mono text-[7px] text-tv-text-muted font-bold group-hover:text-tv-accent-text">{abbr}</span>
      <span className="text-[9px] text-tv-text-secondary group-hover:text-tv-text-primary truncate max-w-[80px]">{owner}</span>
    </button>
  )
}

export function FindingsSection() {
  const { findingFilters, findingSort, actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const [localSearch, setLocalSearch] = useState('')

  const tactics = useMemo(() => getDistinctTactics(), [])
  const owners  = useMemo(() => getDistinctOwners(), [])

  const filteredFindings = useMemo(() => {
    const withSearch = { ...findingFilters, search: localSearch || findingFilters.search }
    return sortFindings(applyFindingFilters(REPORT.findings, withSearch), findingSort)
  }, [findingFilters, findingSort, localSearch])

  function toggleSort(field: SortField) {
    const dir = findingSort.field === field && findingSort.direction === 'asc' ? 'desc' : 'asc'
    dispatch({ type: 'SET_FINDING_SORT', field, direction: dir })
  }

  function toggleSeverity(sev: Severity) {
    const current = findingFilters.severity
    const next = current.includes(sev) ? current.filter(s => s !== sev) : [...current, sev]
    dispatch({ type: 'SET_FINDING_FILTERS', filters: { severity: next } })
  }

  function togglePriority(pri: Priority) {
    const current = findingFilters.priority
    const next = current.includes(pri) ? current.filter(p => p !== pri) : [...current, pri]
    dispatch({ type: 'SET_FINDING_FILTERS', filters: { priority: next } })
  }

  function SortIcon({ field }: { field: SortField }) {
    if (findingSort.field !== field) return <span className="text-tv-text-subtle ml-0.5 text-[8px]">↕</span>
    return <span className="text-[#3b82f6] ml-0.5 text-[8px]">{findingSort.direction === 'asc' ? '↑' : '↓'}</span>
  }

  const hasFilters = findingFilters.severity.length > 0 || findingFilters.priority.length > 0
    || findingFilters.tactic || findingFilters.owner || localSearch

  // Use KPI authoritative values for priority chip counts (matches report narrative)
  const p0Count   = Number(getKPIValue('p0Items') ?? 8)
  const p1Count   = Number(getKPIValue('p1Items') ?? 14)
  const p2Count   = Number(getKPIValue('p2Items') ?? 9)

  return (
    <section id="section-findings" className="mb-10">
      <SectionHeading
        number={5}
        title="Findings"
        subtitle={`${filteredFindings.length} of ${REPORT.findings.length} enumerated findings · ${Object.keys(actionPlan).length} in action plan · report total: ${Number(getKPIValue('totalFindings') ?? 35)}`}
      />

      {/* ── Filter bar ─────────────────────────────────── */}
      <div className="space-y-2 mb-4">
        {/* Row 1: search + tactic + owner + clear */}
        <div className="flex flex-wrap gap-2">
          <div className="flex items-center gap-2 bg-tv-bg-raised border border-tv-border rounded-[3px] px-3 py-1.5 flex-1 min-w-[180px]">
            <span className="text-tv-text-muted text-[12px]">⌕</span>
            <input
              type="text"
              placeholder="Search findings, owners, tactics…"
              value={localSearch}
              onChange={e => setLocalSearch(e.target.value)}
              className="bg-transparent text-[12px] text-tv-text-primary placeholder:text-tv-text-muted outline-none flex-1"
            />
            {localSearch && (
              <button onClick={() => setLocalSearch('')} className="text-tv-text-muted hover:text-tv-text-primary text-[10px]">✕</button>
            )}
          </div>
          <select
            value={findingFilters.tactic}
            onChange={e => dispatch({ type: 'SET_FINDING_FILTERS', filters: { tactic: e.target.value } })}
            className="bg-tv-bg-raised border border-tv-border rounded-[3px] text-[11px] text-tv-text-secondary px-2 py-1.5 outline-none hover:border-tv-border-med"
          >
            <option value="">All Tactics</option>
            {tactics.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select
            value={findingFilters.owner}
            onChange={e => dispatch({ type: 'SET_FINDING_FILTERS', filters: { owner: e.target.value } })}
            className="bg-tv-bg-raised border border-tv-border rounded-[3px] text-[11px] text-tv-text-secondary px-2 py-1.5 outline-none hover:border-tv-border-med"
          >
            <option value="">All Owners</option>
            {owners.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
          {hasFilters && (
            <button
              onClick={() => { dispatch({ type: 'CLEAR_FINDING_FILTERS' }); setLocalSearch('') }}
              className="px-3 py-1.5 text-[10px] text-[#3b82f6] hover:text-tv-accent-text border border-tv-accent rounded-[3px] transition-colors whitespace-nowrap"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Row 2: priority chips + severity chips */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[9px] text-tv-text-muted font-mono uppercase tracking-widest mr-1">Priority</span>
          {([['P0', p0Count, 'text-[#ef4444] bg-tv-sev-crit-bg border-[#7f1d1d]', 'bg-tv-sev-crit-dark border-[#dc2626]'],
             ['P1', p1Count, 'text-[#f97316] bg-tv-sev-high-bg border-[#7c2d12]', 'bg-tv-sev-high-dark border-[#ea580c]'],
             ['P2', p2Count, 'text-[#f59e0b] bg-tv-sev-med-bg border-[#78350f]', 'bg-tv-sev-med-dark border-[#d97706]'],
          ] as [Priority, number, string, string][]).map(([pri, count, baseCls, activeCls]) => {
            const active = findingFilters.priority.includes(pri)
            return (
              <button
                key={pri}
                onClick={() => togglePriority(pri)}
                className={cn(
                  'flex items-center gap-1 px-2 py-1 rounded-[3px] border text-[9px] font-bold transition-all',
                  active ? `${baseCls} ${activeCls.split(' ')[0]} ${activeCls.split(' ')[1]}` : `${baseCls} opacity-60 hover:opacity-100`
                )}
              >
                {pri} <span className="opacity-70">({count})</span>
                {active && <span className="ml-0.5 text-[7px] opacity-60">✕</span>}
              </button>
            )
          })}

          <span className="text-[9px] text-tv-text-muted font-mono uppercase tracking-widest mx-1 pl-2 border-l border-tv-border">Severity</span>
          {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as Severity[]).map(sev => {
            const t = getSeverityTokens(sev)
            const active = findingFilters.severity.includes(sev)
            const count = REPORT.findings.filter(f => f.severity === sev).length
            return (
              <button
                key={sev}
                onClick={() => toggleSeverity(sev)}
                className={cn(
                  'flex items-center gap-1 px-2 py-1 rounded-[3px] border text-[9px] font-bold uppercase tracking-widest transition-all',
                  active ? `${t.pillBg} ${t.pillBorder} ${t.pill}` : 'bg-tv-bg-raised border-tv-border text-tv-text-muted hover:border-tv-border-med'
                )}
              >
                {sev} <span className="opacity-60">({count})</span>
                {active && <span className="ml-0.5 text-[7px] opacity-60">✕</span>}
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Table ─────────────────────────────────────── */}
      <div className="bg-tv-bg-base border border-tv-border rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse">
            <thead>
              <tr className="bg-tv-bg-panel border-b border-tv-border-med">
                {([
                  { label: 'ID',       field: 'id'       as SortField, w: 'w-[72px]'  },
                  { label: 'Priority', field: 'id'       as SortField, w: 'w-[70px]'  },
                  { label: 'Finding',  field: 'title'    as SortField, w: ''          },
                  { label: 'Sev',      field: 'severity' as SortField, w: 'w-[78px]'  },
                  { label: 'Score',    field: 'score'    as SortField, w: 'w-[56px]'  },
                  { label: 'Tactic',   field: 'tactic'   as SortField, w: 'w-[120px]' },
                  { label: 'Owner',    field: 'owner'    as SortField, w: 'w-[140px]' },
                  { label: 'Timeline', field: 'timeline' as SortField, w: 'w-[100px]' },
                  { label: 'Plan',     field: 'id'       as SortField, w: 'w-[72px]'  },
                ]).map(col => (
                  <th
                    key={col.label}
                    onClick={() => col.label !== 'Priority' && col.label !== 'Plan' ? toggleSort(col.field) : undefined}
                    className={cn(
                      'px-3 py-2 text-left font-mono text-[8px] text-tv-text-muted uppercase tracking-widest whitespace-nowrap select-none',
                      col.label !== 'Priority' && col.label !== 'Plan' && 'cursor-pointer hover:text-tv-text-secondary',
                      col.w
                    )}
                  >
                    {col.label}
                    {col.label !== 'Priority' && col.label !== 'Plan' && <SortIcon field={col.field} />}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredFindings.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center">
                    <p className="text-[12px] text-tv-text-muted">No findings match the current filters</p>
                    <button
                      onClick={() => { dispatch({ type: 'CLEAR_FINDING_FILTERS' }); setLocalSearch('') }}
                      className="mt-2 text-[11px] text-[#3b82f6] hover:text-tv-accent-text"
                    >
                      Clear all filters
                    </button>
                  </td>
                </tr>
              )}
              {filteredFindings.map((finding) => {
                const t = getSeverityTokens(finding.severity)
                const isInPlan = !!actionPlan[finding.id]
                const hasRecs = finding.linkedRecommendations.length > 0
                return (
                  <tr
                    key={finding.id}
                    onClick={() => dispatch({ type: 'SELECT_FINDING', id: finding.id })}
                    className={cn(
                      'border-b border-tv-border last:border-b-0 cursor-pointer transition-colors hover:bg-tv-bg-hover',
                      finding.severity === 'CRITICAL' ? 'bg-[rgba(127,29,29,0.08)]' :
                      finding.severity === 'HIGH'     ? 'bg-[rgba(124,45,18,0.05)]' : 'bg-transparent'
                    )}
                    style={{ borderLeft: `3px solid ${finding.severity === 'CRITICAL' ? '#dc262622' : finding.severity === 'HIGH' ? '#ea580c22' : 'var(--tv-border)'}` }}
                  >
                    {/* ID */}
                    <td className="px-3 py-2.5">
                      <FindingIdBadge id={finding.id} />
                    </td>

                    {/* Priority */}
                    <td className="px-3 py-2.5">
                      <PriorityBadge priority={finding.priority} />
                    </td>

                    {/* Finding title + rec badge */}
                    <td className="px-3 py-2.5">
                      <div className="flex items-start gap-2 min-w-0">
                        <p className="text-[11px] text-tv-text-primary leading-snug max-w-[220px] line-clamp-2" title={finding.title}>
                          {finding.title}
                        </p>
                        {hasRecs && (
                          <span className="shrink-0 font-mono text-[7px] text-[#3b82f6] bg-tv-accent-bg border border-tv-accent rounded-[2px] px-1 py-0.5 mt-0.5">
                            {finding.linkedRecommendations[0]}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Severity */}
                    <td className="px-3 py-2.5">
                      <SeverityBadge severity={finding.severity} size="sm" />
                    </td>

                    {/* Score */}
                    <td className="px-3 py-2.5">
                      <span className={cn('font-mono font-bold text-[12px]', t.textBright)}>{finding.score}</span>
                    </td>

                    {/* Tactic */}
                    <td className="px-3 py-2.5">
                      <p className="text-[9px] text-tv-text-secondary truncate max-w-[110px]" title={finding.tactic}>{finding.tactic}</p>
                    </td>

                    {/* Owner chip */}
                    <td className="px-3 py-2.5" onClick={e => e.stopPropagation()}>
                      <OwnerChip
                        owner={finding.owner}
                        onClick={() => dispatch({ type: 'SET_FINDING_FILTERS', filters: { owner: finding.owner } })}
                      />
                    </td>

                    {/* Timeline chip */}
                    <td className="px-3 py-2.5">
                      <TimelineChip timeline={finding.timeline} />
                    </td>

                    {/* Plan toggle */}
                    <td className="px-3 py-2.5" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={() => dispatch({ type: 'TOGGLE_ACTION_PLAN', findingId: finding.id })}
                        className={cn(
                          'px-2 py-1 rounded-[3px] border text-[9px] font-semibold transition-all whitespace-nowrap',
                          isInPlan
                            ? 'bg-tv-sev-low-bg text-[#22c55e] border-[#14532d]'
                            : 'bg-tv-bg-panel text-tv-text-muted border-tv-border hover:border-tv-accent hover:text-tv-accent-text'
                        )}
                      >
                        {isInPlan ? '✓ In Plan' : '+ Plan'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between">
        <p className="text-[9px] text-tv-text-muted">
          Showing {filteredFindings.length} of {REPORT.findings.length} · Click row for full detail · Click owner chip to filter · Sort by column headers
        </p>
        <p className="text-[9px] text-tv-text-muted">
          {Object.keys(actionPlan).length} of {REPORT.findings.length} in action plan
        </p>
      </div>
    </section>
  )
}
