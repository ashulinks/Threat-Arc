import { useState } from 'react'
import { REPORT } from '../../../lib/data'
import { getSeverityTokens } from '../../../lib/severity'
import { useDispatch } from '../../../store/DashboardStore'
import { SectionHeading, SeverityBadge, PriorityBadge } from '../Primitives'
import { cn } from '../../../lib/utils'
import type { AttackPathNode, AttackPathEdge, NodeType, Severity } from '../../../types'

// ── Layout constants ──────────────────────────────────────────────
const NW      = 152   // node width
const NH      = 76    // node height
const COL_GAP = 210   // left-edge to left-edge spacing
const ROW_GAP = 112   // top-edge to top-edge spacing
const PHASE_H = 26    // phase label strip height
const TOP_PAD = PHASE_H + 10   // y offset for first row of nodes

// ── Hardcoded grid layout per tab ────────────────────────────────
const LAYOUTS: Record<string, Record<string, { col: number; row: number }>> = {
  ap1: {
    'node-internet':        { col: 0, row: 0 },
    'node-malicious-email': { col: 1, row: 0 },
    'node-sendgrid':        { col: 2, row: 0 },
    'node-cs-agent':        { col: 3, row: 0 },
    'node-prompt-injection':{ col: 4, row: 0 },
    'node-redis':           { col: 3, row: 1 },
    'node-financial-agent': { col: 5, row: 0 },
    'node-banking-api':     { col: 6, row: 0 },
    'node-s3-audit':        { col: 6, row: 1 },
  },
  ap2: {
    'node2-phishing':            { col: 0, row: 1 },
    'node2-api-key':             { col: 1, row: 1 },
    'node2-compromised-agent':   { col: 2, row: 1 },
    'node2-grpc':                { col: 3, row: 1 },
    'node2-finance-agents':      { col: 4, row: 0 },
    'node2-data-agents':         { col: 4, row: 1 },
    'node2-it-ops':              { col: 4, row: 2 },
  },
}

// Phase labels per tab — derived from actual attack kill-chain phases
const PHASE_LABELS: Record<string, string[]> = {
  ap1: ['Entry', 'Vector', 'Delivery', 'Foothold', 'Technique', 'Pivot', 'Impact'],
  ap2: ['Entry', 'Credential', 'Foothold', 'Lateral', 'Blast Radius'],
}

// ── Node type visual config ───────────────────────────────────────
type NodeCfg = { borderColor: string; bg: string; typeLabel: string; icon: string }

const NODE_CFG: Record<NodeType, NodeCfg> = {
  entry:       { borderColor: '#1d4ed8', bg: 'var(--tv-accent-bg)',    typeLabel: 'Entry',       icon: '→'  },
  vector:      { borderColor: '#ea580c', bg: 'var(--tv-sev-high-bg)',  typeLabel: 'Vector',      icon: '⚡' },
  delivery:    { borderColor: '#d97706', bg: 'var(--tv-sev-med-bg)',   typeLabel: 'Delivery',    icon: '▷'  },
  compromised: { borderColor: '#dc2626', bg: 'var(--tv-sev-crit-bg)',  typeLabel: 'Compromised', icon: '✦'  },
  technique:   { borderColor: '#7c3aed', bg: 'var(--tv-accent-bg)',    typeLabel: 'Technique',   icon: '⊛'  },
  persistence: { borderColor: '#d97706', bg: 'var(--tv-sev-med-bg)',   typeLabel: 'Persistence', icon: '⊙'  },
  target:      { borderColor: '#dc2626', bg: 'var(--tv-sev-crit-bg)',  typeLabel: 'Target',      icon: '◉'  },
  impact:      { borderColor: '#ef4444', bg: 'var(--tv-sev-crit-bg)',  typeLabel: 'Impact',      icon: '!!'  },
  cover:       { borderColor: '#374151', bg: 'var(--tv-bg-raised)',    typeLabel: 'Cover',       icon: '◌'  },
}

// ── Position calculations ─────────────────────────────────────────
type Pos = { x: number; y: number; col: number; row: number }

function buildPositions(tabId: string, nodes: AttackPathNode[]): Record<string, Pos> {
  const layout = LAYOUTS[tabId] ?? {}
  return nodes.reduce<Record<string, Pos>>((acc, n) => {
    const slot = layout[n.id]
    if (slot) {
      acc[n.id] = {
        x:   slot.col * COL_GAP,
        y:   TOP_PAD + slot.row * ROW_GAP,
        col: slot.col,
        row: slot.row,
      }
    }
    return acc
  }, {})
}

function canvasSize(positions: Record<string, Pos>) {
  let maxX = 0, maxY = 0
  for (const p of Object.values(positions)) {
    maxX = Math.max(maxX, p.x)
    maxY = Math.max(maxY, p.y)
  }
  return { w: maxX + NW + 12, h: maxY + NH + 16 }
}

// ── Edge routing ─────────────────────────────────────────────────
function edgePath(edge: AttackPathEdge, positions: Record<string, Pos>): string {
  const fp = positions[edge.from]
  const tp = positions[edge.to]
  if (!fp || !tp) return ''

  const sameCol  = fp.col === tp.col
  const goesDown = tp.row > fp.row

  if (sameCol && goesDown) {
    // Vertical: exit bottom-center → enter top-center
    const x1 = fp.x + NW / 2, y1 = fp.y + NH
    const x2 = tp.x + NW / 2, y2 = tp.y
    const my = (y1 + y2) / 2
    return `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`
  }

  // Horizontal: exit right-center → enter left-center
  const x1 = fp.x + NW, y1 = fp.y + NH / 2
  const x2 = tp.x,       y2 = tp.y + NH / 2
  const mx = (x1 + x2) / 2
  return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`
}

function edgeColor(style: string): string {
  if (style === 'critical')        return '#dc2626'
  if (style === 'high')            return '#ea580c'
  if (style === 'critical-dashed') return '#dc2626'
  return 'var(--tv-border-strong)'
}

function edgeIsDashed(style: string): boolean {
  return style === 'dashed' || style === 'critical-dashed'
}

function isPrimaryNode(nodeId: string, edges: AttackPathEdge[]): boolean {
  const incoming = edges.filter(e => e.to === nodeId)
  if (incoming.length === 0) return true
  return incoming.some(e => e.style === 'critical' || e.style === 'high')
}

// ── Node card ────────────────────────────────────────────────────
function NodeCard({
  node, selected, primary, onClick,
}: {
  node: AttackPathNode
  selected: boolean
  primary: boolean
  onClick: () => void
}) {
  const cfg = NODE_CFG[node.type] ?? NODE_CFG.entry
  const safeSev = (['CRITICAL','HIGH','MEDIUM','LOW','OK'] as Severity[]).includes(node.severity as Severity)
    ? node.severity as Severity : 'LOW'
  const sevT = getSeverityTokens(safeSev)

  const labelColor = node.type === 'impact' || node.type === 'target' ? sevT.textBright
    : node.type === 'entry' ? '#93c5fd'
    : 'var(--tv-text-primary)'

  return (
    <div
      onClick={onClick}
      className={cn(
        'absolute cursor-pointer rounded-[3px] transition-all',
        selected
          ? 'ring-2 ring-[#f59e0b] ring-offset-2 ring-offset-[#050810] z-20'
          : 'hover:ring-1 hover:ring-[#3b82f6] hover:ring-offset-1 hover:ring-offset-[#050810] z-10',
        !primary && 'opacity-65'
      )}
      style={{
        width: NW,
        height: NH,
        border: `1px solid ${cfg.borderColor}50`,
        borderLeft: `3px solid ${cfg.borderColor}`,
        backgroundColor: cfg.bg,
      }}
    >
      {/* Type badge — top right */}
      <div
        className="absolute top-0 right-0 px-1.5 py-0.5 text-[7px] font-mono font-bold uppercase tracking-wide rounded-bl-[2px]"
        style={{
          color: cfg.borderColor,
          backgroundColor: `${cfg.borderColor}20`,
        }}
      >
        {cfg.icon} {cfg.typeLabel}
      </div>

      {/* Content */}
      <div className="px-2.5 pt-2 pb-2 h-full flex flex-col justify-between overflow-hidden">
        {/* Label */}
        <div className="pr-16">
          <p
            className="text-[11px] font-bold leading-snug"
            style={{ color: labelColor }}
          >
            {node.label}
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-1">
          {node.mitreTech ? (
            <span className="font-mono text-[8px] text-tv-text-muted bg-tv-bg-base border border-tv-border rounded-[2px] px-1 py-0.5">
              {node.mitreTech}
            </span>
          ) : <span />}
          <SeverityBadge severity={safeSev} size="sm" />
        </div>
      </div>
    </div>
  )
}

// ── Evidence panel ───────────────────────────────────────────────
function EvidencePanel({
  scenario,
  selectedNode,
  onClose,
  onDrillFinding,
}: {
  scenario: { label: string; subtitle: string; severity: Severity; score: number; scoreMax: number }
  selectedNode: AttackPathNode | null
  onClose: () => void
  onDrillFinding: (nodeId: string) => void
}) {
  if (!selectedNode) {
    return (
      <div className="space-y-3">
        {/* Scenario summary */}
        <div className="bg-tv-bg-panel border border-tv-border rounded-md p-4">
          <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-2">Scenario</p>
          <p className="text-[13px] font-bold text-tv-text-primary mb-1.5 leading-snug">{scenario.label}</p>
          <p className="text-[10px] text-tv-text-secondary mb-3 leading-relaxed">{scenario.subtitle}</p>
          <div className="flex items-center justify-between">
            <SeverityBadge severity={scenario.severity} />
            <span className="font-mono text-[11px] text-[#ef4444] font-bold">
              Risk {scenario.score}/{scenario.scoreMax}
            </span>
          </div>
        </div>

        {/* Node legend */}
        <div className="bg-tv-bg-panel border border-tv-border rounded-md p-4">
          <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-3">Node Type Legend</p>
          <div className="space-y-2">
            {(Object.entries(NODE_CFG) as [NodeType, NodeCfg][]).map(([type, cfg]) => (
              <div key={type} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-[2px] shrink-0"
                  style={{
                    backgroundColor: `${cfg.borderColor}25`,
                    border: `1.5px solid ${cfg.borderColor}`,
                  }}
                />
                <span className="text-[9px] text-tv-text-secondary">{cfg.typeLabel}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[9px] text-tv-text-muted italic">
            Click any node to inspect evidence, MITRE mapping, and business impact.
          </p>
        </div>

        {/* Path key */}
        <div className="bg-tv-bg-panel border border-tv-border rounded-md p-4">
          <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-3">Path Key</p>
          <div className="space-y-2">
            {[
              { color: '#dc2626', label: 'Primary critical path', dashed: false },
              { color: '#ea580c', label: 'High-risk step',        dashed: false },
              { color: '#dc2626', label: 'Critical + persistence', dashed: true },
              { color: 'var(--tv-border-strong)', label: 'Lateral / secondary',   dashed: true },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-2">
                <svg width="28" height="8" className="shrink-0">
                  <line
                    x1="0" y1="4" x2="28" y2="4"
                    stroke={item.color}
                    strokeWidth={item.dashed ? 1.5 : 2.5}
                    strokeDasharray={item.dashed ? '4 2' : undefined}
                  />
                </svg>
                <span className="text-[9px] text-tv-text-secondary">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Node selected → show full evidence
  const cfg    = NODE_CFG[selectedNode.type] ?? NODE_CFG.entry
  const safeSev = (['CRITICAL','HIGH','MEDIUM','LOW','OK'] as Severity[]).includes(selectedNode.severity as Severity)
    ? selectedNode.severity as Severity : 'LOW'

  return (
    <div
      className="bg-tv-bg-base border rounded-md overflow-hidden"
      style={{ borderColor: `${cfg.borderColor}55` }}
    >
      {/* Header */}
      <div className="flex items-start justify-between p-4 border-b border-tv-border">
        <div className="flex-1 min-w-0 pr-2">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span
              className="font-mono text-[8px] uppercase tracking-wider px-1.5 py-0.5 rounded-[2px]"
              style={{
                color: cfg.borderColor,
                backgroundColor: `${cfg.borderColor}20`,
                border: `1px solid ${cfg.borderColor}40`,
              }}
            >
              {cfg.icon} {cfg.typeLabel}
            </span>
            <SeverityBadge severity={safeSev} size="sm" />
          </div>
          <p className="text-[13px] font-bold text-tv-text-primary leading-snug mb-1">{selectedNode.label}</p>
          {selectedNode.mitreTech && (
            <span className="inline-flex font-mono text-[9px] text-tv-text-muted bg-tv-bg-base border border-tv-border rounded-[2px] px-1.5 py-0.5">
              {selectedNode.mitreTech}
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          className="text-tv-text-muted hover:text-tv-text-primary text-[12px] shrink-0 transition-colors mt-0.5"
        >
          ✕
        </button>
      </div>

      {/* Evidence */}
      <div className="p-4 space-y-4">
        <div>
          <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-wider mb-1.5">
            Supporting Evidence
          </p>
          <div className="bg-tv-bg-panel border border-tv-border rounded-[3px] p-3">
            <p className="text-[10px] italic text-tv-text-secondary leading-relaxed border-l-2 border-[#2563eb] pl-2.5">
              "{selectedNode.evidence}"
            </p>
            {selectedNode.sourceDoc && (
              <span className="inline-flex mt-2 font-mono text-[8px] text-tv-text-muted bg-tv-bg-base border border-tv-border rounded-[2px] px-1.5 py-0.5">
                {selectedNode.sourceDoc}
              </span>
            )}
          </div>
        </div>

        {selectedNode.impact && (
          <div>
            <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-wider mb-1.5">
              Business Impact
            </p>
            <p className="text-[10px] text-tv-text-secondary leading-relaxed">{selectedNode.impact}</p>
          </div>
        )}

        <button
          onClick={() => onDrillFinding(selectedNode.id)}
          className="block text-[10px] text-[#3b82f6] hover:text-tv-accent-text font-medium transition-colors"
        >
          View linked finding →
        </button>
      </div>
    </div>
  )
}

// ── Main section ─────────────────────────────────────────────────
export function AttackPathSection() {
  const dispatch = useDispatch()
  const { attackPathScenarios } = REPORT
  const [activeScenarioIdx, setActiveScenarioIdx] = useState(0)
  const [activeTabIdx,      setActiveTabIdx]      = useState(0)
  const [selectedNode,      setSelectedNode]      = useState<AttackPathNode | null>(null)

  const scenario = attackPathScenarios[activeScenarioIdx]
  if (!scenario) return null
  const tab = scenario.tabs[activeTabIdx]
  if (!tab) return null

  const positions = buildPositions(tab.id, tab.nodes)
  const { w: svgW, h: svgH } = canvasSize(positions)
  const phases = PHASE_LABELS[tab.id] ?? []

  function handleNodeClick(node: AttackPathNode) {
    setSelectedNode(prev => (prev?.id === node.id ? null : node))
  }

  function handleDrillFinding(nodeId: string) {
    const linked = REPORT.findings.find(f => f.linkedAttackPathNodes.includes(nodeId))
    if (linked) dispatch({ type: 'SELECT_FINDING', id: linked.id })
    else dispatch({ type: 'DRILL_FINDINGS', filters: {} })
  }

  // Arrow marker IDs
  const MARKERS = [
    { id: 'arr-crit', fill: '#dc2626' },
    { id: 'arr-high', fill: '#ea580c' },
    { id: 'arr-dim',  fill: 'var(--tv-border-strong)' },
  ]

  function markerId(style: string): string {
    if (style === 'critical') return 'arr-crit'
    if (style === 'high')     return 'arr-high'
    return 'arr-dim'
  }

  return (
    <section id="section-attack-path" className="mb-10">
      <SectionHeading
        number={3}
        title="Attack Path Visualization"
        subtitle="Hover any node for document evidence from your uploaded files · Click nodes to open findings · Two critical scenarios"
      />

      {/* Scenario card header */}
      <div className="bg-tv-bg-panel border border-tv-border rounded-md mb-4 overflow-hidden">
        {/* Scenario selector row — only shown if multiple scenarios */}
        {attackPathScenarios.length > 1 && (
          <div className="flex border-b border-tv-border">
            {attackPathScenarios.map((s, i) => (
              <button
                key={s.id}
                onClick={() => { setActiveScenarioIdx(i); setActiveTabIdx(0); setSelectedNode(null) }}
                className={cn(
                  'px-4 py-2 text-[10px] font-medium border-b-2 whitespace-nowrap transition-all',
                  activeScenarioIdx === i
                    ? 'border-[#2563eb] text-tv-text-primary'
                    : 'border-transparent text-tv-text-muted hover:text-tv-text-secondary'
                )}
              >
                Scenario {i + 1}
              </button>
            ))}
          </div>
        )}

        {/* Scenario info + tabs */}
        <div className="px-4 pt-4 pb-3">
          <p className="text-[14px] font-bold text-tv-text-primary leading-snug mb-1">
            {scenario.label}
          </p>
          <p className="text-[11px] text-tv-text-muted mb-4 leading-relaxed">
            {scenario.subtitle}
          </p>

          {/* Path tab pills */}
          {scenario.tabs.length > 1 && (
            <div className="flex gap-2 flex-wrap">
              {scenario.tabs.map((t, i) => (
                <button
                  key={t.id}
                  onClick={() => { setActiveTabIdx(i); setSelectedNode(null) }}
                  className={cn(
                    'px-4 py-1.5 rounded-full border text-[11px] font-medium whitespace-nowrap transition-all',
                    activeTabIdx === i
                      ? 'border-[#2563eb] text-[#2563eb] bg-[#eff6ff]'
                      : 'border-tv-border-med text-tv-text-muted hover:border-tv-border-strong hover:text-tv-text-secondary bg-tv-bg-base'
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-4">

        {/* ── Canvas ───────────────────────────────────────── */}
        <div className="bg-tv-bg-deep border border-tv-border rounded-md overflow-hidden">

          {/* Diagram area */}
          <div className="overflow-x-auto p-4">
            <div className="relative" style={{ width: svgW, height: svgH }}>

              {/* Phase column labels */}
              {phases.map((phase, i) => (
                <div
                  key={phase}
                  className="absolute flex items-center"
                  style={{ left: i * COL_GAP, top: 0, width: NW, height: PHASE_H }}
                >
                  <span className="font-mono text-[8px] text-tv-text-subtle uppercase tracking-widest truncate">
                    {phase}
                  </span>
                </div>
              ))}

              {/* Phase separator */}
              <div
                className="absolute border-b border-tv-border"
                style={{ left: 0, top: PHASE_H, width: '100%', height: 1 }}
              />

              {/* SVG edges (behind nodes) */}
              <svg
                className="absolute inset-0 pointer-events-none overflow-visible"
                width={svgW}
                height={svgH}
              >
                <defs>
                  {MARKERS.map(m => (
                    <marker
                      key={m.id}
                      id={m.id}
                      markerWidth="6"
                      markerHeight="5"
                      refX="5.5"
                      refY="2.5"
                      orient="auto"
                    >
                      <polygon points="0 0, 6 2.5, 0 5" fill={m.fill} />
                    </marker>
                  ))}
                </defs>

                {tab.edges.map((edge, i) => {
                  const d = edgePath(edge, positions)
                  if (!d) return null
                  const color  = edgeColor(edge.style)
                  const dashed = edgeIsDashed(edge.style)
                  const primary = edge.style === 'critical' || edge.style === 'high'
                  return (
                    <path
                      key={i}
                      d={d}
                      stroke={color}
                      strokeWidth={primary ? 2 : 1.5}
                      fill="none"
                      strokeDasharray={dashed ? '5 3' : undefined}
                      opacity={primary ? 1 : 0.45}
                      markerEnd={`url(#${markerId(edge.style)})`}
                    />
                  )
                })}
              </svg>

              {/* Nodes (above edges) */}
              {tab.nodes.map(node => {
                const pos = positions[node.id]
                if (!pos) return null
                return (
                  <div key={node.id} className="absolute" style={{ left: pos.x, top: pos.y }}>
                    <NodeCard
                      node={node}
                      selected={selectedNode?.id === node.id}
                      primary={isPrimaryNode(node.id, tab.edges)}
                      onClick={() => handleNodeClick(node)}
                    />
                  </div>
                )
              })}
            </div>
          </div>

          {/* Bottom info strip */}
          <div className="border-t border-tv-border px-4 py-2.5 flex items-center gap-4 flex-wrap justify-between">
            <div className="flex items-center gap-4 flex-wrap">
              {[
                { color: '#dc2626', label: 'Critical path', dashed: false },
                { color: '#ea580c', label: 'High-risk step', dashed: false },
                { color: '#dc2626', label: 'Critical + persistence', dashed: true },
                { color: 'var(--tv-border-strong)', label: 'Lateral / secondary', dashed: true },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-1.5">
                  <svg width="24" height="8" className="shrink-0">
                    <line
                      x1="0" y1="4" x2="24" y2="4"
                      stroke={item.color}
                      strokeWidth={item.dashed ? 1.5 : 2.5}
                      strokeDasharray={item.dashed ? '4 2' : undefined}
                    />
                  </svg>
                  <span className="text-[9px] text-tv-text-muted">{item.label}</span>
                </div>
              ))}
            </div>
            {/* Scenario 1 timeline hint */}
            {tab.id === 'ap1' && (
              <p className="font-mono text-[8px] text-tv-text-muted">
                T+0s: Email received &nbsp;→&nbsp; T+30s: Injection executes &nbsp;→&nbsp; T+120s: Fraud complete
              </p>
            )}
            {tab.id === 'ap2' && (
              <p className="font-mono text-[8px] text-tv-text-muted">
                Single compromised agent → 150+ agent blast radius via gRPC mTLS
              </p>
            )}
          </div>
        </div>

        {/* ── Evidence panel ──────────────────────────────── */}
        <EvidencePanel
          scenario={{
            label:    scenario.label,
            subtitle: scenario.subtitle,
            severity: scenario.severity,
            score:    scenario.score,
            scoreMax: scenario.scoreMax,
          }}
          selectedNode={selectedNode}
          onClose={() => setSelectedNode(null)}
          onDrillFinding={handleDrillFinding}
        />
      </div>
    </section>
  )
}
