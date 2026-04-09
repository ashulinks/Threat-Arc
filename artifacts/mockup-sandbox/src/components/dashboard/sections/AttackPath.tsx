import { useState } from 'react'
import { REPORT } from '../../../lib/data'
import { getSeverityTokens } from '../../../lib/severity'
import { useDispatch } from '../../../store/DashboardStore'
import { SectionHeading, SeverityBadge, TechniqueBadge, EvidenceBlock, FindingIdBadge } from '../Primitives'
import { cn } from '../../../lib/utils'
import type { AttackPathNode, AttackPathEdge } from '../../../types'

const NODE_WIDTH = 160
const NODE_HEIGHT = 64
const H_GAP = 40
const V_GAP = 16

function positionNodes(nodes: AttackPathNode[]): Record<string, { x: number; y: number }> {
  const positions: Record<string, { x: number; y: number }> = {}
  const typeOrder: Record<string, number> = {
    entry: 0, vector: 1, delivery: 2, compromised: 3, technique: 3,
    persistence: 4, target: 5, impact: 6, cover: 4,
  }

  const groups: Record<number, AttackPathNode[]> = {}
  nodes.forEach(n => {
    const col = typeOrder[n.type] ?? 3
    if (!groups[col]) groups[col] = []
    groups[col].push(n)
  })

  const colKeys = Object.keys(groups).map(Number).sort()
  colKeys.forEach((col, ci) => {
    const nodesInCol = groups[col]
    nodesInCol.forEach((n, ri) => {
      positions[n.id] = {
        x: ci * (NODE_WIDTH + H_GAP) + 10,
        y: ri * (NODE_HEIGHT + V_GAP) + 10,
      }
    })
  })

  return positions
}

function NodeCard({ node, onClick, selected }: { node: AttackPathNode; onClick: () => void; selected: boolean }) {
  const t = getSeverityTokens(node.severity)
  const isImpact = node.type === 'impact' || node.type === 'target'
  const isEntry = node.type === 'entry' || node.type === 'cover'
  return (
    <div
      onClick={onClick}
      className={cn(
        'absolute cursor-pointer rounded-[3px] transition-all border',
        isImpact ? `${t.bgCard} ${t.border}` :
        isEntry ? 'bg-[#111b2e] border-[#243552]' :
        `bg-[#0d1424] ${t.border}`,
        selected ? 'outline outline-2 outline-[#2563eb]' : 'hover:outline hover:outline-1 hover:outline-[#3b82f6]',
        node.type === 'impact' ? 'border-2' : 'border',
        'border-l-[3px]'
      )}
      style={{
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
        borderLeftColor: node.type === 'entry' ? '#243552' : undefined,
      }}
    >
      <div className="px-2.5 py-2 h-full flex flex-col justify-between overflow-hidden"
        style={{ borderLeftColor: isEntry ? '#243552' : undefined }}>
        <div>
          <p className={cn('text-[10px] font-semibold leading-snug line-clamp-2', isImpact ? t.textBright : 'text-[#f0f4ff]')}>
            {node.label}
          </p>
          {node.mitreTech && (
            <TechniqueBadge id={node.mitreTech} className="mt-1" />
          )}
        </div>
        <div className="flex items-center justify-between">
          <span className={cn('font-mono text-[8px] uppercase tracking-wider',
            isImpact ? t.textBright : isEntry ? 'text-[#4f6a96]' : 'text-[#8fa3c8]')}>
            {node.type}
          </span>
          <SeverityBadge severity={node.severity} size="sm" />
        </div>
      </div>
    </div>
  )
}

function EdgeLines({ edges, positions }: { edges: AttackPathEdge[]; positions: Record<string, { x: number; y: number }> }) {
  return (
    <>
      {edges.map((edge, i) => {
        const from = positions[edge.from]
        const to = positions[edge.to]
        if (!from || !to) return null

        const x1 = from.x + NODE_WIDTH
        const y1 = from.y + NODE_HEIGHT / 2
        const x2 = to.x
        const y2 = to.y + NODE_HEIGHT / 2
        const mx = (x1 + x2) / 2

        const strokeColor = edge.style === 'critical' || edge.style === 'critical-dashed' ? '#dc2626'
          : edge.style === 'high' ? '#ea580c'
          : '#2d4268'
        const isDashed = edge.style === 'dashed' || edge.style === 'critical-dashed'

        return (
          <g key={i}>
            <path
              d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
              stroke={strokeColor}
              strokeWidth={1.5}
              fill="none"
              strokeDasharray={isDashed ? '4 3' : undefined}
              markerEnd="url(#arrowhead)"
            />
          </g>
        )
      })}
    </>
  )
}

export function AttackPathSection() {
  const dispatch = useDispatch()
  const { attackPathScenarios } = REPORT
  const [activeScenario, setActiveScenario] = useState(0)
  const [activeTab, setActiveTab] = useState(0)
  const [selectedNode, setSelectedNode] = useState<AttackPathNode | null>(null)

  const scenario = attackPathScenarios[activeScenario]
  if (!scenario) return null

  const tab = scenario.tabs[activeTab]
  if (!tab) return null

  const positions = positionNodes(tab.nodes)
  const svgWidth = Math.max(...Object.values(positions).map(p => p.x + NODE_WIDTH)) + 20
  const svgHeight = Math.max(...Object.values(positions).map(p => p.y + NODE_HEIGHT)) + 20

  return (
    <section id="section-attack-path" className="mb-10">
      <SectionHeading
        number={3}
        title="Attack Path Visualization"
        subtitle="Interactive attack scenario map grounded in report evidence"
      />

      {/* Scenario tabs */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {attackPathScenarios.map((s, i) => (
          <button
            key={s.id}
            onClick={() => { setActiveScenario(i); setActiveTab(0); setSelectedNode(null) }}
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-[3px] border text-[11px] font-medium transition-all',
              activeScenario === i
                ? 'bg-[#0a1a3a] border-[#1e4da6] text-[#93c5fd]'
                : 'bg-[#111b2e] border-[#1c2d47] text-[#4f6a96] hover:border-[#243552] hover:text-[#8fa3c8]'
            )}
          >
            <SeverityBadge severity={s.severity} size="sm" />
            <span>{s.label}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5">
        {/* Canvas */}
        <div className="bg-[#050810] border border-[#1c2d47] rounded-md overflow-auto">
          {/* Path tabs */}
          {scenario.tabs.length > 1 && (
            <div className="flex border-b border-[#1c2d47] overflow-x-auto">
              {scenario.tabs.map((t, i) => (
                <button
                  key={t.id}
                  onClick={() => { setActiveTab(i); setSelectedNode(null) }}
                  className={cn(
                    'px-4 py-2 text-[10px] font-medium border-b-[2px] whitespace-nowrap transition-all',
                    activeTab === i
                      ? 'border-b-[#2563eb] text-[#f0f4ff] bg-[#0a1a3a]'
                      : 'border-b-transparent text-[#4f6a96] hover:text-[#8fa3c8]'
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {/* SVG diagram */}
          <div className="p-4 overflow-x-auto overflow-y-auto min-h-[300px]">
            <div className="relative" style={{ width: svgWidth, height: svgHeight, minHeight: 200 }}>
              <svg className="absolute inset-0 pointer-events-none" width={svgWidth} height={svgHeight}>
                <defs>
                  <marker id="arrowhead" markerWidth="6" markerHeight="5" refX="6" refY="2.5" orient="auto">
                    <polygon points="0 0, 6 2.5, 0 5" fill="#2d4268" />
                  </marker>
                </defs>
                <EdgeLines edges={tab.edges} positions={positions} />
              </svg>

              {tab.nodes.map(node => (
                <div key={node.id} className="absolute" style={{ left: positions[node.id]?.x, top: positions[node.id]?.y }}>
                  <NodeCard
                    node={node}
                    selected={selectedNode?.id === node.id}
                    onClick={() => setSelectedNode(selectedNode?.id === node.id ? null : node)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Evidence panel */}
        <div className="space-y-4">
          {/* Scenario meta */}
          <div className="bg-[#0d1424] border border-[#1c2d47] rounded-md p-4">
            <p className="font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-2">Scenario</p>
            <p className="text-[13px] font-bold text-[#f0f4ff] mb-1">{scenario.label}</p>
            <p className="text-[11px] text-[#8fa3c8] mb-3">{scenario.subtitle}</p>
            <div className="flex items-center justify-between">
              <SeverityBadge severity={scenario.severity} />
              <span className="font-mono text-[11px] text-[#ef4444]">
                Risk: {scenario.score}/{scenario.scoreMax}
              </span>
            </div>
          </div>

          {selectedNode ? (
            <div className="bg-[#0d1424] border border-[#1c2d47] rounded-md p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest">Node Evidence</p>
                <button onClick={() => setSelectedNode(null)} className="text-[#4f6a96] hover:text-[#f0f4ff] text-[12px]">✕</button>
              </div>
              <p className="text-[13px] font-bold text-[#f0f4ff] mb-1">{selectedNode.label}</p>
              <div className="flex items-center gap-2 mb-3">
                <SeverityBadge severity={selectedNode.severity} size="sm" />
                {selectedNode.mitreTech && <TechniqueBadge id={selectedNode.mitreTech} />}
              </div>
              <EvidenceBlock quote={selectedNode.evidence} sourceDoc={selectedNode.sourceDoc} />
              {selectedNode.impact && (
                <div className="mt-3">
                  <p className="font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest mb-1">Impact</p>
                  <p className="text-[11px] text-[#8fa3c8]">{selectedNode.impact}</p>
                </div>
              )}
              <button
                onClick={() => {
                  const linked = REPORT.findings.find(f =>
                    f.linkedAttackPathNodes.includes(selectedNode.id)
                  )
                  if (linked) dispatch({ type: 'SELECT_FINDING', id: linked.id })
                  else dispatch({ type: 'DRILL_FINDINGS', filters: {} })
                }}
                className="mt-3 text-[10px] text-[#3b82f6] hover:text-[#93c5fd] transition-colors font-medium"
              >
                View linked finding →
              </button>
            </div>
          ) : (
            <div className="bg-[#0d1424] border border-[#1c2d47] rounded-md p-4">
              <p className="text-[11px] text-[#4f6a96]">Click any node in the diagram to view evidence and linked findings.</p>
              <div className="mt-4 space-y-2">
                <p className="font-mono text-[9px] text-[#4f6a96] uppercase tracking-widest">Legend</p>
                {[
                  { color: '#dc2626', label: 'Critical edge' },
                  { color: '#ea580c', label: 'High edge' },
                  { color: '#2d4268', label: 'Lateral / discovery edge', dashed: true },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-2">
                    <svg width="30" height="10">
                      <line x1="0" y1="5" x2="30" y2="5" stroke={item.color} strokeWidth="1.5" strokeDasharray={item.dashed ? '4 3' : undefined} />
                    </svg>
                    <span className="text-[10px] text-[#4f6a96]">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
