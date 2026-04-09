import { useState } from 'react'
import { REPORT } from '../../../lib/data'
import { getSeverityTokens } from '../../../lib/severity'
import { useDispatch } from '../../../store/DashboardStore'
import { SectionHeading, SeverityBadge, PriorityBadge } from '../Primitives'
import { cn } from '../../../lib/utils'
import type { MitreTechnique, MitreTactic, Severity } from '../../../types'

const SEV_ORDER: Severity[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'OK']

const SEV_HEX: Record<string, string> = {
  CRITICAL: '#dc2626',
  HIGH:     '#ea580c',
  MEDIUM:   '#d97706',
  LOW:      '#16a34a',
  OK:       'var(--tv-border)',
}

function tacticMaxSeverity(tactic: MitreTactic): Severity {
  for (const s of SEV_ORDER) {
    if (tactic.techniques.some(t => t.severity === s)) return s
  }
  return 'OK'
}

function tacticFindingCount(tactic: MitreTactic): number {
  const ids = new Set<string>()
  tactic.techniques.forEach(t => t.linkedFindingIds.forEach(id => ids.add(id)))
  return ids.size
}

export function MITRESection() {
  const dispatch = useDispatch()
  const { mitreTactics, findings } = REPORT
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null)
  const [sevFilter, setSevFilter] = useState<Severity[]>([])

  const allTechs = mitreTactics.flatMap(t => t.techniques)
  const selectedTech = allTechs.find(t => t.id === selectedTechId) ?? null
  const selectedTactic = mitreTactics.find(t => t.techniques.some(te => te.id === selectedTechId)) ?? null

  const critCount = allTechs.filter(t => t.severity === 'CRITICAL').length
  const highCount = allTechs.filter(t => t.severity === 'HIGH').length
  const medCount  = allTechs.filter(t => t.severity === 'MEDIUM').length
  const totalFindingIds = new Set(allTechs.flatMap(t => t.linkedFindingIds)).size

  const linkedFindings = selectedTech
    ? findings.filter(f => selectedTech.linkedFindingIds.includes(f.id))
    : []

  function toggleSevFilter(sev: Severity) {
    setSevFilter(prev => prev.includes(sev) ? prev.filter(s => s !== sev) : [...prev, sev])
    setSelectedTechId(null)
  }

  function handleTacticClick(tactic: MitreTactic) {
    dispatch({ type: 'DRILL_FINDINGS', filters: { tactic: tactic.name } })
  }

  function handleTechniqueClick(tech: MitreTechnique) {
    setSelectedTechId(prev => (prev === tech.id ? null : tech.id))
  }

  return (
    <section id="section-mitre" className="mb-10">
      <SectionHeading
        number={2}
        title="MITRE ATT&CK Coverage"
        subtitle={`${mitreTactics.length} tactics · ${allTechs.length} techniques · ${totalFindingIds} linked findings`}
      />

      {/* ── Filter strip ─────────────────────────────────── */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        {([
          { sev: 'CRITICAL' as Severity, count: critCount },
          { sev: 'HIGH'     as Severity, count: highCount },
          { sev: 'MEDIUM'   as Severity, count: medCount  },
        ]).map(({ sev, count }) => {
          const t = getSeverityTokens(sev)
          const active = sevFilter.includes(sev)
          return (
            <button
              key={sev}
              onClick={() => toggleSevFilter(sev)}
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1.5 rounded-[3px] border transition-all text-[10px] font-bold',
                active
                  ? `${t.bgCard} ${t.border} ${t.textBright} shadow-[0_0_0_1px_currentColor_inset]`
                  : `${t.bgCard} ${t.border} ${t.textBright} opacity-55 hover:opacity-100`
              )}
            >
              <span className={cn('w-1.5 h-1.5', t.accent)} />
              {count} {t.label}
              {active && <span className="ml-0.5 text-[8px] opacity-60">✕</span>}
            </button>
          )
        })}
        {sevFilter.length > 0 && (
          <button
            onClick={() => { setSevFilter([]); setSelectedTechId(null) }}
            className="text-[9px] text-tv-text-muted hover:text-tv-text-secondary border border-tv-border rounded-[3px] px-2 py-1 transition-colors"
          >
            Clear filter
          </button>
        )}
        <p className="ml-auto text-[9px] text-tv-text-muted italic hidden lg:block">
          Tactic header → drill findings &nbsp;·&nbsp; Technique → analyst chain
        </p>
      </div>

      {/* ── MITRE Grid ───────────────────────────────────── */}
      <div className="overflow-x-auto">
        <div
          className="bg-tv-bg-base border border-tv-border rounded-md overflow-hidden"
          style={{ minWidth: 960 }}
        >
          {/* Tactic headers */}
          <div
            className="grid border-b-2 border-tv-border"
            style={{ gridTemplateColumns: `repeat(${mitreTactics.length}, 1fr)` }}
          >
            {mitreTactics.map((tactic) => {
              const maxSev    = tacticMaxSeverity(tactic)
              const t         = getSeverityTokens(maxSev)
              const findingCt = tacticFindingCount(tactic)
              const isActive  = selectedTactic?.id === tactic.id
              const dimmed    = sevFilter.length > 0 && !tactic.techniques.some(te => sevFilter.includes(te.severity))

              return (
                <button
                  key={tactic.id}
                  onClick={() => handleTacticClick(tactic)}
                  title={`Drill findings for ${tactic.name}`}
                  className={cn(
                    'group border-r border-tv-border last:border-r-0 px-2 py-2.5 text-left transition-all',
                    maxSev === 'CRITICAL' ? 'bg-[rgba(127,29,29,0.22)] hover:bg-[rgba(127,29,29,0.36)]' :
                    maxSev === 'HIGH'     ? 'bg-[rgba(124,45,18,0.16)] hover:bg-[rgba(124,45,18,0.28)]' :
                    'bg-tv-bg-panel hover:bg-tv-bg-hover',
                    dimmed && 'opacity-20',
                    isActive && 'ring-b-2'
                  )}
                  style={isActive ? { borderBottom: `2px solid ${SEV_HEX[maxSev]}` } : {}}
                >
                  <p className={cn('font-mono text-[7.5px] tracking-wider', isActive ? t.textBright : 'text-tv-text-muted')}>
                    {tactic.id}
                  </p>
                  <p className={cn(
                    'text-[9px] font-bold mt-0.5 leading-snug transition-colors',
                    isActive ? t.textBright : 'text-tv-text-secondary group-hover:text-tv-text-primary'
                  )}>
                    {tactic.name}
                  </p>
                  <div className="flex items-center gap-1 mt-1.5">
                    <span className="font-mono text-[7.5px] font-semibold" style={{ color: SEV_HEX[maxSev] }}>
                      {tactic.techniques.length}T
                    </span>
                    {findingCt > 0 && (
                      <span className="text-[7.5px] text-tv-text-muted">· {findingCt}F</span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>

          {/* Technique cells */}
          <div
            className="grid"
            style={{ gridTemplateColumns: `repeat(${mitreTactics.length}, 1fr)` }}
          >
            {mitreTactics.map((tactic) => {
              const dimmedCol = sevFilter.length > 0 && !tactic.techniques.some(te => sevFilter.includes(te.severity))
              return (
                <div
                  key={tactic.id}
                  className={cn(
                    'border-r border-tv-border last:border-r-0 flex flex-col',
                    dimmedCol && 'opacity-20'
                  )}
                >
                  {tactic.techniques.map((tech) => {
                    const t         = getSeverityTokens(tech.severity)
                    const pct       = Math.round((tech.score / tech.scoreMax) * 100)
                    const isSelected = selectedTechId === tech.id
                    const dimmedByFilter = sevFilter.length > 0 && !sevFilter.includes(tech.severity)
                    const hexColor = SEV_HEX[tech.severity] ?? 'var(--tv-border)'

                    return (
                      <button
                        key={tech.id}
                        onClick={() => handleTechniqueClick(tech)}
                        title={`${tech.id}: ${tech.name} — click to view analyst chain`}
                        className={cn(
                          'w-full relative border-b border-tv-border last:border-b-0 p-2 text-left transition-all',
                          tech.severity === 'CRITICAL' ? 'bg-[rgba(127,29,29,0.14)]' :
                          tech.severity === 'HIGH'     ? 'bg-[rgba(124,45,18,0.09)]' :
                          tech.severity === 'MEDIUM'   ? 'bg-[rgba(120,53,15,0.05)]' : '',
                          isSelected
                            ? 'ring-2 ring-inset ring-[#f59e0b] bg-tv-sev-med-bg z-10'
                            : 'hover:bg-tv-accent-hover',
                          dimmedByFilter && !isSelected && 'opacity-25'
                        )}
                        style={{ borderLeft: `3px solid ${hexColor}` }}
                      >
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
                        )}

                        <p className="font-mono text-[7.5px] font-bold leading-none" style={{ color: hexColor }}>
                          {tech.id}
                        </p>
                        <p className="text-[9px] text-tv-text-secondary leading-snug mt-0.5 line-clamp-2">
                          {tech.name}
                        </p>

                        {/* Score bar */}
                        <div className="flex items-center gap-1 mt-1.5">
                          <div className="flex-1 h-[2px] bg-tv-bg-base">
                            <div className={cn('h-full', t.bar)} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="font-mono text-[7px]" style={{ color: hexColor }}>
                            {tech.score}/{tech.scoreMax}
                          </span>
                        </div>

                        {/* Finding count badge */}
                        {tech.linkedFindingIds.length > 0 && (
                          <div className="mt-1">
                            <span
                              className="font-mono text-[7px] px-1 py-0.5 rounded-[2px] border"
                              style={{
                                color: hexColor,
                                borderColor: hexColor + '40',
                                backgroundColor: hexColor + '16',
                              }}
                            >
                              {tech.linkedFindingIds.length}F
                            </span>
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── Relationship chain panel ──────────────────────── */}
      {selectedTech && selectedTactic && (
        <div className="mt-3 bg-tv-bg-deep border border-[#f59e0b] rounded-md overflow-hidden">
          {/* Chain header */}
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-tv-border bg-tv-bg-raised">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-mono text-[8px] text-[#f59e0b] uppercase tracking-widest shrink-0">
                Analyst Chain
              </span>
              <span className="text-[9px] text-tv-text-muted truncate">
                {selectedTactic.id} · {selectedTactic.name}
                <span className="mx-1.5 opacity-40">→</span>
                {selectedTech.id} · {selectedTech.name}
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => dispatch({ type: 'DRILL_FINDINGS', filters: { tactic: selectedTactic.name } })}
                className="text-[10px] text-[#3b82f6] hover:text-tv-accent-text font-medium transition-colors whitespace-nowrap"
              >
                Filter findings →
              </button>
              <button
                onClick={() => setSelectedTechId(null)}
                className="text-tv-text-muted hover:text-tv-text-primary text-[11px] transition-colors"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Chain body: 3 columns */}
          <div className="grid grid-cols-3 divide-x divide-tv-border">
            {/* Col 1: Tactic */}
            <div className="p-4">
              <p className="font-mono text-[7.5px] text-tv-text-muted uppercase tracking-widest mb-2.5">
                01 · Tactic
              </p>
              <p className="font-mono text-[9px] text-tv-text-muted mb-0.5">{selectedTactic.id}</p>
              <p className="text-[13px] font-bold text-tv-text-primary leading-snug mb-1.5">{selectedTactic.name}</p>
              <p className="text-[10px] text-tv-text-secondary mb-3">
                {selectedTactic.techniques.length} techniques · {tacticFindingCount(selectedTactic)} linked findings
              </p>
              <button
                onClick={() => handleTacticClick(selectedTactic)}
                className="text-[10px] text-[#3b82f6] hover:text-tv-accent-text transition-colors"
              >
                All {selectedTactic.name} findings →
              </button>
            </div>

            {/* Col 2: Technique */}
            <div className="p-4">
              <p className="font-mono text-[7.5px] text-tv-text-muted uppercase tracking-widest mb-2.5">
                02 · Technique
              </p>
              <p
                className="font-mono text-[9px] mb-0.5 font-bold"
                style={{ color: SEV_HEX[selectedTech.severity] }}
              >
                {selectedTech.id}
              </p>
              <p className="text-[13px] font-bold text-tv-text-primary leading-snug mb-2">{selectedTech.name}</p>
              <div className="flex items-center gap-2 mb-3">
                <SeverityBadge severity={selectedTech.severity} size="sm" />
                <span className="font-mono text-[10px] text-tv-text-secondary">
                  Score {selectedTech.score}/{selectedTech.scoreMax}
                </span>
              </div>
              <div className="h-[3px] bg-tv-bg-base rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.round((selectedTech.score / selectedTech.scoreMax) * 100)}%`,
                    backgroundColor: SEV_HEX[selectedTech.severity],
                  }}
                />
              </div>
            </div>

            {/* Col 3: Findings + Owner + Timeline */}
            <div className="p-4">
              <p className="font-mono text-[7.5px] text-tv-text-muted uppercase tracking-widest mb-2.5">
                03 · Findings · Owner · Timeline
              </p>
              {linkedFindings.length === 0 ? (
                <p className="text-[10px] text-tv-text-muted italic leading-relaxed">
                  No findings directly linked to this technique in the report data.
                  {selectedTech.linkedFindingIds.length === 0 && ' Technique observed; finding data not enumerated.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {linkedFindings.map(f => (
                    <div key={f.id} className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className="font-mono text-[9px] font-bold"
                          style={{ color: SEV_HEX[f.severity] }}
                        >
                          {f.id}
                        </span>
                        <SeverityBadge severity={f.severity} size="sm" />
                        <PriorityBadge priority={f.priority} />
                      </div>
                      <p className="text-[11px] text-tv-text-primary font-medium leading-snug">{f.title}</p>
                      <p className="text-[9px] text-tv-text-muted">{f.owner} · {f.timeline}</p>
                      <button
                        onClick={() => dispatch({ type: 'SELECT_FINDING', id: f.id })}
                        className="text-[9px] text-[#3b82f6] hover:text-tv-accent-text text-left transition-colors"
                      >
                        View finding detail →
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <p className="mt-2 text-[9px] text-tv-text-muted">
        MITRE ATT&amp;CK v14 · Score = Likelihood × Impact (max 25) · T = techniques observed · F = linked findings
      </p>
    </section>
  )
}
