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
        className="absolute inset-0 bg-black/60"
        onClick={() => dispatch({ type: 'SELECT_FINDING', id: null })}
      />

      {/* Modal */}
      <div className="relative w-full max-w-[680px] max-h-[90vh] overflow-y-auto mx-4 bg-tv-bg-modal border border-tv-border-med rounded-lg shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-tv-bg-modal border-b border-tv-border px-6 py-4 flex items-start justify-between z-10">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <FindingIdBadge id={finding.id} />
              <SeverityBadge severity={finding.severity} />
              <PriorityBadge priority={finding.priority} />
            </div>
            <h2 className="text-[16px] font-bold text-tv-text-primary leading-tight">{finding.title}</h2>
          </div>
          <button
            onClick={() => dispatch({ type: 'SELECT_FINDING', id: null })}
            className="ml-4 text-tv-text-muted hover:text-tv-text-primary text-lg flex-shrink-0 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="px-6 py-4 space-y-5">
          {/* Score + Tactic + Technique row */}
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div>
                <span className="block font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-1">Tactic</span>
                <span className="text-[12px] text-tv-text-secondary">{finding.tactic}</span>
              </div>
              <div>
                <span className="block font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-1">Technique</span>
                <TechniqueBadge id={finding.technique} />
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <ScoreDisplay likelihood={finding.likelihood} impact={finding.impact} />
              <div className="text-right">
                <span className="block font-mono text-[9px] text-tv-text-muted uppercase tracking-widest">Timeline</span>
                <span className={cn('text-[11px] font-semibold', finding.timeline.includes('0–30') ? 'text-[#ef4444]' : finding.timeline.includes('30–90') ? 'text-[#f97316]' : 'text-[#f59e0b]')}>
                  {finding.timeline}
                </span>
              </div>
            </div>
          </div>

          {/* Evidence */}
          <div>
            <span className="block font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-2">Evidence</span>
            <EvidenceBlock quote={finding.evidence} sourceDoc={finding.sourceDoc} />
          </div>

          {/* Business Impact */}
          <div>
            <span className="block font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-2">Business Impact</span>
            <p className="text-[12px] text-tv-text-secondary leading-relaxed">{finding.businessImpact}</p>
          </div>

          {/* Mitigation Steps */}
          {finding.mitigationSteps.length > 0 && (
            <div>
              <span className="block font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-2">Mitigation Steps</span>
              <ol className="space-y-1.5">
                {finding.mitigationSteps.map((step, i) => (
                  <li key={i} className="flex gap-2 text-[12px] text-tv-text-secondary">
                    <span className="font-mono text-[10px] text-tv-text-muted mt-0.5 flex-shrink-0">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Meta row */}
          <div className="grid grid-cols-2 gap-4 bg-tv-bg-raised rounded-[3px] p-3 border border-tv-border">
            <div>
              <span className="block font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-1">Owner</span>
              <span className="text-[12px] text-tv-text-primary font-medium">{finding.owner}</span>
            </div>
            <div>
              <span className="block font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-1">Priority</span>
              <PriorityBadge priority={finding.priority} />
            </div>
          </div>

          {/* Linked Recommendations */}
          {finding.linkedRecommendations.length > 0 && (
            <div>
              <span className="block font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-2">Linked Recommendations</span>
              <div className="flex flex-wrap gap-1.5">
                {finding.linkedRecommendations.map(id => (
                  <span key={id} className="font-mono text-[10px] text-tv-accent-text bg-tv-accent-bg border border-tv-accent rounded-[2px] px-1.5 py-0.5">
                    {id}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Linked Compliance */}
          {finding.linkedCompliance.length > 0 && (
            <div>
              <span className="block font-mono text-[9px] text-tv-text-muted uppercase tracking-widest mb-2">Compliance Frameworks</span>
              <div className="flex flex-wrap gap-1.5">
                {finding.linkedCompliance.map(id => (
                  <span key={id} className="font-mono text-[9px] text-tv-text-secondary bg-tv-bg-raised border border-tv-border rounded-[2px] px-1.5 py-0.5">
                    {id}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-tv-bg-modal border-t border-tv-border px-6 py-3 flex items-center justify-between">
          <button
            onClick={() => dispatch({ type: 'TOGGLE_ACTION_PLAN', findingId: finding.id })}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-[3px] text-[11px] font-semibold border transition-all',
              isInPlan
                ? 'bg-tv-sev-low-bg text-[#22c55e] border-[#14532d] hover:bg-tv-sev-low-bg'
                : 'bg-tv-accent-bg text-tv-accent-text border-tv-accent hover:bg-tv-accent-hover'
            )}
          >
            {isInPlan ? '✓ In Action Plan' : '+ Add to Plan'}
          </button>
          <button
            onClick={() => dispatch({ type: 'SELECT_FINDING', id: null })}
            className="px-4 py-2 rounded-[3px] text-[11px] text-tv-text-muted border border-tv-border hover:border-tv-border-med hover:text-tv-text-secondary transition-all"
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
    <div className="fixed right-0 top-12 bottom-0 z-[250] w-[340px] bg-tv-bg-panel border-l border-tv-border-med shadow-2xl overflow-y-auto">
      <div className="flex items-center justify-between px-4 py-3 border-b border-tv-border">
        <span className="text-[12px] font-semibold text-tv-text-primary">Node Evidence</span>
        <button onClick={() => dispatch({ type: 'SELECT_NODE', id: null })} className="text-tv-text-muted hover:text-tv-text-primary">✕</button>
      </div>
      <div className="p-4">
        <span className="font-mono text-[9px] text-tv-text-muted uppercase tracking-widest">Node ID</span>
        <p className="text-[12px] text-tv-text-secondary mt-1">{activeNodeId}</p>
        <p className="text-[11px] text-tv-text-muted mt-4">Click attack path nodes in the diagram to view evidence and linked findings.</p>
      </div>
    </div>
  )
}
