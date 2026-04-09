import { useEffect } from 'react'
import { useDashboard, useDispatch } from '../../store/DashboardStore'
import { getFindingById } from '../../lib/data'
import { SeverityBadge, PriorityBadge, FindingIdBadge, TechniqueBadge, EvidenceBlock, ScoreDisplay } from './Primitives'
import { getSeverityTokens } from '../../lib/severity'
import { cn } from '../../lib/utils'

export function FindingDetailModal() {
  const { selectedFindingId, actionPlan } = useDashboard()
  const dispatch = useDispatch()
  const finding = selectedFindingId ? getFindingById(selectedFindingId) : null

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') dispatch({ type: 'SELECT_FINDING', id: null })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dispatch])

  if (!finding) return null

  const t = getSeverityTokens(finding.severity)
  const isInPlan = !!actionPlan[finding.id]

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#050810]/90"
        onClick={() => dispatch({ type: 'SELECT_FINDING', id: null })}
      />

      {/* Modal */}
      <div className="relative w-full max-w-[680px] max-h-[90vh] overflow-y-auto mx-4 bg-[#1a2540] border border-[#243552] rounded-lg shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-[#1a2540] border-b border-[#1c2d47] px-6 py-4 flex items-start justify-between z-10">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <FindingIdBadge id={finding.id} />
              <SeverityBadge severity={finding.severity} />
              <PriorityBadge priority={finding.priority} />
            </div>
            <h2 className="text-[16px] font-bold text-[#f0f4ff] leading-tight">{finding.title}</h2>
          </div>
          <button
            onClick={() => dispatch({ type: 'SELECT_FINDING', id: null })}
            className="ml-4 text-[#4f6a96] hover:text-[#f0f4ff] text-lg flex-shrink-0 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="px-6 py-4 space-y-5">
          {/* Score + Tactic + Technique row */}
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div>
                <span className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-1">Tactic</span>
                <span className="text-[12px] text-[#8fa3c8]">{finding.tactic}</span>
              </div>
              <div>
                <span className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-1">Technique</span>
                <TechniqueBadge id={finding.technique} />
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <ScoreDisplay likelihood={finding.likelihood} impact={finding.impact} />
              <div className="text-right">
                <span className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest">Timeline</span>
                <span className={cn('text-[11px] font-semibold', finding.timeline.includes('0–30') ? 'text-[#ef4444]' : finding.timeline.includes('30–90') ? 'text-[#f97316]' : 'text-[#f59e0b]')}>
                  {finding.timeline}
                </span>
              </div>
            </div>
          </div>

          {/* Evidence */}
          <div>
            <span className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-2">Evidence</span>
            <EvidenceBlock quote={finding.evidence} sourceDoc={finding.sourceDoc} />
          </div>

          {/* Business Impact */}
          <div>
            <span className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-2">Business Impact</span>
            <p className="text-[12px] text-[#8fa3c8] leading-relaxed">{finding.businessImpact}</p>
          </div>

          {/* Mitigation Steps */}
          {finding.mitigationSteps.length > 0 && (
            <div>
              <span className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-2">Mitigation Steps</span>
              <ol className="space-y-1.5">
                {finding.mitigationSteps.map((step, i) => (
                  <li key={i} className="flex gap-2 text-[12px] text-[#8fa3c8]">
                    <span className="font-mono text-[10px] text-[#4f6a96] mt-0.5 flex-shrink-0">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Meta row */}
          <div className="grid grid-cols-2 gap-4 bg-[#111b2e] rounded-[3px] p-3 border border-[#1c2d47]">
            <div>
              <span className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-1">Owner</span>
              <span className="text-[12px] text-[#f0f4ff] font-medium">{finding.owner}</span>
            </div>
            <div>
              <span className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-1">Priority</span>
              <PriorityBadge priority={finding.priority} />
            </div>
          </div>

          {/* Linked Recommendations */}
          {finding.linkedRecommendations.length > 0 && (
            <div>
              <span className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-2">Linked Recommendations</span>
              <div className="flex flex-wrap gap-1.5">
                {finding.linkedRecommendations.map(id => (
                  <span key={id} className="font-mono text-[10px] text-[#93c5fd] bg-[#0a1a3a] border border-[#1e4da6] rounded-[2px] px-1.5 py-0.5">
                    {id}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Linked Compliance */}
          {finding.linkedCompliance.length > 0 && (
            <div>
              <span className="block font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-2">Compliance Frameworks</span>
              <div className="flex flex-wrap gap-1.5">
                {finding.linkedCompliance.map(id => (
                  <span key={id} className="font-mono text-[9px] text-[#8fa3c8] bg-[#111b2e] border border-[#1c2d47] rounded-[2px] px-1.5 py-0.5">
                    {id}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-[#1a2540] border-t border-[#1c2d47] px-6 py-3 flex items-center justify-between">
          <button
            onClick={() => dispatch({ type: 'TOGGLE_ACTION_PLAN', findingId: finding.id })}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-[3px] text-[11px] font-semibold border transition-all',
              isInPlan
                ? 'bg-[#03160a] text-[#22c55e] border-[#14532d] hover:bg-[#021208]'
                : 'bg-[#0a1a3a] text-[#93c5fd] border-[#1e4da6] hover:bg-[#0f2654]'
            )}
          >
            {isInPlan ? '✓ In Action Plan' : '+ Add to Plan'}
          </button>
          <button
            onClick={() => dispatch({ type: 'SELECT_FINDING', id: null })}
            className="px-4 py-2 rounded-[3px] text-[11px] text-[#4f6a96] border border-[#1c2d47] hover:border-[#243552] hover:text-[#8fa3c8] transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Node Evidence Drawer ───────────────────────────────────────
export function NodeEvidenceDrawer() {
  const { activeNodeId } = useDashboard()
  const dispatch = useDispatch()

  if (!activeNodeId) return null

  return (
    <div className="fixed right-0 top-12 bottom-0 z-[250] w-[340px] bg-[#0d1424] border-l border-[#243552] shadow-2xl overflow-y-auto">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#1c2d47]">
        <span className="text-[12px] font-semibold text-[#f0f4ff]">Node Evidence</span>
        <button onClick={() => dispatch({ type: 'SELECT_NODE', id: null })} className="text-[#4f6a96] hover:text-[#f0f4ff]">✕</button>
      </div>
      <div className="p-4">
        <span className="font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest">Node ID</span>
        <p className="text-[12px] text-[#8fa3c8] mt-1">{activeNodeId}</p>
        <p className="text-[11px] text-[#4f6a96] mt-4">Click attack path nodes in the diagram to view evidence and linked findings.</p>
      </div>
    </div>
  )
}
