import { REPORT } from '../../../lib/data'
import { getSeverityTokens } from '../../../lib/severity'
import { useDispatch } from '../../../store/DashboardStore'
import { SectionHeading } from '../Primitives'
import { cn } from '../../../lib/utils'
import type { MitreTechnique, Severity } from '../../../types'

export function MITRESection() {
  const dispatch = useDispatch()
  const { mitreTactics, findings } = REPORT

  const totalTechniques = mitreTactics.reduce((acc, t) => acc + t.techniques.length, 0)
  const critCount = mitreTactics.flatMap(t => t.techniques).filter(t => t.severity === 'CRITICAL').length
  const highCount = mitreTactics.flatMap(t => t.techniques).filter(t => t.severity === 'HIGH').length
  const medCount = mitreTactics.flatMap(t => t.techniques).filter(t => t.severity === 'MEDIUM').length

  function handleTechniqueClick(tech: MitreTechnique) {
    if (tech.linkedFindingIds.length === 1) {
      dispatch({ type: 'SELECT_FINDING', id: tech.linkedFindingIds[0] })
    } else {
      dispatch({ type: 'DRILL_FINDINGS', filters: { tactic: '' } })
    }
  }

  function handleTacticClick(tacticName: string) {
    dispatch({ type: 'DRILL_FINDINGS', filters: { tactic: tacticName } })
  }

  return (
    <section id="section-mitre" className="mb-10">
      <SectionHeading
        number={2}
        title="MITRE ATT&CK Coverage"
        subtitle={`${mitreTactics.length} tactics · ${totalTechniques} techniques · ${findings.length} linked findings`}
      />

      {/* Summary chips */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1f0a0d] border border-[#7f1d1d] rounded-[3px]">
          <span className="w-2 h-2 rounded-none bg-[#dc2626]" />
          <span className="text-[10px] font-bold text-[#ef4444]">{critCount} Critical</span>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1c1002] border border-[#7c2d12] rounded-[3px]">
          <span className="w-2 h-2 rounded-none bg-[#ea580c]" />
          <span className="text-[10px] font-bold text-[#f97316]">{highCount} High</span>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1a1408] border border-[#78350f] rounded-[3px]">
          <span className="w-2 h-2 rounded-none bg-[#d97706]" />
          <span className="text-[10px] font-bold text-[#f59e0b]">{medCount} Medium</span>
        </div>
        <p className="ml-auto text-[10px] text-[#4f6a96]">Click any tactic header or technique to drill into linked findings</p>
      </div>

      {/* MITRE Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[900px] bg-[#0d1424] border border-[#1c2d47] rounded-md overflow-hidden">
          {/* Tactic headers */}
          <div className="grid" style={{ gridTemplateColumns: `repeat(${mitreTactics.length}, 1fr)` }}>
            {mitreTactics.map((tactic) => {
              const tacticSev = tactic.techniques.length > 0
                ? (tactic.techniques.some(t => t.severity === 'CRITICAL') ? 'CRITICAL'
                  : tactic.techniques.some(t => t.severity === 'HIGH') ? 'HIGH'
                  : 'MEDIUM')
                : 'OK'
              const t = getSeverityTokens(tacticSev as Severity)
              return (
                <button
                  key={tactic.id}
                  onClick={() => handleTacticClick(tactic.name)}
                  className={cn(
                    'bg-[#111b2e] border-r border-b border-[#1c2d47] last:border-r-0 px-2 py-2.5 text-center hover:bg-[#162038] transition-colors group'
                  )}
                >
                  <p className="font-mono text-[8px] text-[#4f6a96] uppercase tracking-wider">{tactic.id}</p>
                  <p className={cn('text-[10px] font-semibold mt-0.5 group-hover:text-[#f0f4ff] transition-colors', tacticSev !== 'OK' ? t.textBright : 'text-[#8fa3c8]')}>
                    {tactic.name}
                  </p>
                </button>
              )
            })}
          </div>

          {/* Technique cells */}
          <div className="grid" style={{ gridTemplateColumns: `repeat(${mitreTactics.length}, 1fr)` }}>
            {mitreTactics.map((tactic) => (
              <div key={tactic.id} className="border-r border-[#1c2d47] last:border-r-0">
                {tactic.techniques.map((tech) => {
                  const t = getSeverityTokens(tech.severity)
                  const pct = Math.round((tech.score / tech.scoreMax) * 100)
                  return (
                    <button
                      key={tech.id}
                      onClick={() => handleTechniqueClick(tech)}
                      className={cn(
                        'w-full border-b border-[#1c2d47] last:border-b-0 px-2 py-2 text-left hover:outline hover:outline-1 hover:outline-[#2563eb] transition-colors',
                        tech.severity === 'CRITICAL' ? 'bg-[rgba(127,29,29,0.20)]' :
                        tech.severity === 'HIGH' ? 'bg-[rgba(124,45,18,0.15)]' :
                        tech.severity === 'MEDIUM' ? 'bg-[rgba(120,53,15,0.10)]' : 'bg-transparent',
                        'hover:bg-[#162038]'
                      )}
                    >
                      <p className={cn('font-mono text-[8px] font-bold', t.textBright)}>{tech.id}</p>
                      <p className="text-[9px] text-[#8fa3c8] leading-snug mt-0.5 line-clamp-2">{tech.name}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <div className="flex-1 h-[2px] bg-[#162038]">
                          <div className={cn('h-full', t.bar)} style={{ width: `${pct}%` }} />
                        </div>
                        <span className={cn('font-mono text-[8px]', t.textBright)}>{tech.score}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-2 text-[10px] text-[#4f6a96]">
        Framework: MITRE ATT&CK · Score: Likelihood × Impact · Click tactic header to filter findings table
      </p>
    </section>
  )
}
