import { useMemo, useState } from 'react'
import { REPORT, getDistinctOwners, getDistinctTactics } from '../../../lib/data'
import { applyFindingFilters, sortFindings } from '../../../lib/filters'
import { useDashboard, useDispatch } from '../../../store/DashboardStore'
import { SeverityBadge, PriorityBadge, FindingIdBadge, TechniqueBadge, SectionHeading } from '../Primitives'
import { getSeverityTokens, timelineToSeverity } from '../../../lib/severity'
import { cn } from '../../../lib/utils'
import type { SortField } from '../../../types'

export function FindingsSection() {
  const { findingFilters, findingSort, actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const [localSearch, setLocalSearch] = useState('')

  const tactics = useMemo(() => getDistinctTactics(), [])
  const owners = useMemo(() => getDistinctOwners(), [])

  const filteredFindings = useMemo(() => {
    const withSearch = { ...findingFilters, search: localSearch || findingFilters.search }
    return sortFindings(applyFindingFilters(REPORT.findings, withSearch), findingSort)
  }, [findingFilters, findingSort, localSearch])

  function toggleSort(field: SortField) {
    const dir = findingSort.field === field && findingSort.direction === 'asc' ? 'desc' : 'asc'
    dispatch({ type: 'SET_FINDING_SORT', field, direction: dir })
  }

  function SortIcon({ field }: { field: SortField }) {
    if (findingSort.field !== field) return <span className="text-[#2d4268] ml-0.5">↕</span>
    return <span className="text-[#3b82f6] ml-0.5">{findingSort.direction === 'asc' ? '↑' : '↓'}</span>
  }

  const COLS: { label: string; field: SortField; width?: string }[] = [
    { label: 'ID', field: 'id', width: 'w-[80px]' },
    { label: 'Finding', field: 'title' },
    { label: 'Severity', field: 'severity', width: 'w-[90px]' },
    { label: 'Tactic', field: 'tactic', width: 'w-[130px]' },
    { label: 'Technique', field: 'technique', width: 'w-[120px]' },
    { label: 'Score', field: 'score', width: 'w-[60px]' },
    { label: 'Owner', field: 'owner', width: 'w-[120px]' },
    { label: 'Timeline', field: 'timeline', width: 'w-[110px]' },
    { label: 'Plan', field: 'id', width: 'w-[90px]' },
  ]

  return (
    <section id="section-findings" className="mb-10">
      <SectionHeading
        number={5}
        title="Findings"
        subtitle={`${filteredFindings.length} of ${REPORT.findings.length} findings shown`}
      />

      {/* Filter bar */}
      <div className="flex flex-wrap gap-2 mb-4">
        {/* Search input */}
        <div className="flex items-center gap-2 bg-[#111b2e] border border-[#1c2d47] rounded-[3px] px-3 py-1.5 flex-1 min-w-[200px]">
          <span className="text-[#4f6a96] text-[12px]">⌕</span>
          <input
            type="text"
            placeholder="Search findings…"
            value={localSearch}
            onChange={e => setLocalSearch(e.target.value)}
            className="bg-transparent text-[12px] text-[#f0f4ff] placeholder:text-[#4f6a96] outline-none flex-1"
          />
          {localSearch && (
            <button onClick={() => setLocalSearch('')} className="text-[#4f6a96] hover:text-[#f0f4ff] text-[10px]">✕</button>
          )}
        </div>

        {/* Severity chips */}
        <div className="flex items-center gap-1">
          {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const).map(sev => {
            const t = getSeverityTokens(sev)
            const active = findingFilters.severity.includes(sev)
            return (
              <button
                key={sev}
                onClick={() => {
                  const current = findingFilters.severity
                  const next = active ? current.filter(s => s !== sev) : [...current, sev]
                  dispatch({ type: 'SET_FINDING_FILTERS', filters: { severity: next } })
                }}
                className={cn(
                  'px-2.5 py-1 rounded-[3px] border text-[9px] font-bold uppercase tracking-widest transition-all',
                  active ? `${t.pillBg} ${t.pillBorder} ${t.pill}` : 'bg-[#111b2e] border-[#1c2d47] text-[#4f6a96] hover:border-[#243552]'
                )}
              >
                {sev}
              </button>
            )
          })}
        </div>

        {/* Tactic filter */}
        <select
          value={findingFilters.tactic}
          onChange={e => dispatch({ type: 'SET_FINDING_FILTERS', filters: { tactic: e.target.value } })}
          className="bg-[#111b2e] border border-[#1c2d47] rounded-[3px] text-[11px] text-[#8fa3c8] px-2 py-1.5 outline-none hover:border-[#243552]"
        >
          <option value="">All Tactics</option>
          {tactics.map(t => <option key={t} value={t}>{t}</option>)}
        </select>

        {/* Owner filter */}
        <select
          value={findingFilters.owner}
          onChange={e => dispatch({ type: 'SET_FINDING_FILTERS', filters: { owner: e.target.value } })}
          className="bg-[#111b2e] border border-[#1c2d47] rounded-[3px] text-[11px] text-[#8fa3c8] px-2 py-1.5 outline-none hover:border-[#243552]"
        >
          <option value="">All Owners</option>
          {owners.map(o => <option key={o} value={o}>{o}</option>)}
        </select>

        {/* Clear */}
        {(findingFilters.severity.length > 0 || findingFilters.tactic || findingFilters.owner || localSearch) && (
          <button
            onClick={() => { dispatch({ type: 'CLEAR_FINDING_FILTERS' }); setLocalSearch('') }}
            className="px-3 py-1.5 text-[10px] text-[#3b82f6] hover:text-[#93c5fd] border border-[#1e4da6] rounded-[3px] transition-colors"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-[#0d1424] border border-[#1c2d47] rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr className="bg-[#111b2e] border-b border-[#243552]">
                {COLS.map(col => (
                  <th
                    key={col.field + col.label}
                    onClick={() => toggleSort(col.field)}
                    className={cn(
                      'px-3 py-2 text-left font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest cursor-pointer hover:text-[#8fa3c8] whitespace-nowrap select-none',
                      col.width
                    )}
                  >
                    {col.label}
                    {col.label !== 'Plan' && <SortIcon field={col.field} />}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredFindings.length === 0 && (
                <tr>
                  <td colSpan={COLS.length} className="px-4 py-12 text-center">
                    <p className="text-[12px] text-[#4f6a96]">No findings match the current filters</p>
                    <button
                      onClick={() => { dispatch({ type: 'CLEAR_FINDING_FILTERS' }); setLocalSearch('') }}
                      className="mt-2 text-[11px] text-[#3b82f6] hover:text-[#93c5fd]"
                    >
                      Clear all filters
                    </button>
                  </td>
                </tr>
              )}
              {filteredFindings.map((finding, i) => {
                const t = getSeverityTokens(finding.severity)
                const tl = timelineToSeverity(finding.timeline)
                const tlT = getSeverityTokens(tl)
                const isInPlan = !!actionPlan[finding.id]
                return (
                  <tr
                    key={finding.id}
                    onClick={() => dispatch({ type: 'SELECT_FINDING', id: finding.id })}
                    className={cn(
                      'border-b border-[#1c2d47] last:border-b-0 cursor-pointer transition-colors hover:bg-[#162038]',
                      i % 2 === 0 ? 'bg-[#0d1424]' : 'bg-[#080d1a]',
                      finding.severity === 'CRITICAL' ? 'bg-[rgba(127,29,29,0.06)]' :
                      finding.severity === 'HIGH' ? 'bg-[rgba(124,45,18,0.04)]' : ''
                    )}
                  >
                    <td className="px-3 py-2.5 w-[80px]">
                      <FindingIdBadge id={finding.id} />
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-[12px] text-[#f0f4ff] max-w-[220px] truncate" title={finding.title}>
                        {finding.title}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 w-[90px]">
                      <SeverityBadge severity={finding.severity} size="sm" />
                    </td>
                    <td className="px-3 py-2.5 w-[130px]">
                      <p className="text-[10px] text-[#8fa3c8] truncate max-w-[120px]" title={finding.tactic}>{finding.tactic}</p>
                    </td>
                    <td className="px-3 py-2.5 w-[120px]">
                      <TechniqueBadge id={finding.technique} />
                    </td>
                    <td className="px-3 py-2.5 w-[60px]">
                      <span className={cn('font-mono font-bold text-[12px]', t.textBright)}>{finding.score}</span>
                    </td>
                    <td className="px-3 py-2.5 w-[120px]">
                      <p className="text-[11px] text-[#8fa3c8] truncate max-w-[110px]" title={finding.owner}>{finding.owner}</p>
                    </td>
                    <td className="px-3 py-2.5 w-[110px]">
                      <span className={cn('text-[10px] font-semibold', tlT.textBright)}>{finding.timeline}</span>
                    </td>
                    <td className="px-3 py-2.5 w-[90px]" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={(e) => { e.stopPropagation(); dispatch({ type: 'TOGGLE_ACTION_PLAN', findingId: finding.id }) }}
                        className={cn(
                          'px-2 py-1 rounded-[3px] border text-[9px] font-semibold transition-all',
                          isInPlan
                            ? 'bg-[#03160a] text-[#22c55e] border-[#14532d]'
                            : 'bg-[#0d1424] text-[#4f6a96] border-[#1c2d47] hover:border-[#1e4da6] hover:text-[#93c5fd]'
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
        <p className="text-[10px] text-[#4f6a96]">
          Showing {filteredFindings.length} findings · Click any row for full detail · Sort by column headers
        </p>
        <p className="text-[10px] text-[#4f6a96]">
          {Object.keys(actionPlan).length} in action plan
        </p>
      </div>
    </section>
  )
}
