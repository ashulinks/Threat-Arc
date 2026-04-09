import { useState, useRef, useEffect } from 'react'
import { REPORT } from '../../../lib/data'
import { getSeverityTokens } from '../../../lib/severity'
import { useDispatch } from '../../../store/DashboardStore'
import { SectionHeading, SeverityBadge, PriorityBadge } from '../Primitives'
import { cn } from '../../../lib/utils'
import type { AttackPathNode, AttackPathEdge, NodeType, Severity } from '../../../types'

// ── Layout constants ──────────────────────────────────────────────
const R        = 36    // circle radius (px)
const COL_GAP  = 160   // center-to-center horizontal spacing
const ROW_GAP  = 130   // center-to-center vertical spacing
const LEFT_PAD = R + 28  // left offset so leftmost circle isn't clipped
const TOP_PAD  = R + 24  // y of top-row circle center (no phase strip)
const LABEL_W  = 110   // label text area width (centered under circle)

// ── Hardcoded grid layout per tab ─────────────────────────────────
// ap1: 3-row diamond — main path through middle, branches up/down
const LAYOUTS: Record<string, Record<string, { col: number; row: number }>> = {
  ap1: {
    'node-internet':        { col: 0, row: 1 },  // middle — entry
    'node-malicious-email': { col: 1, row: 1 },  // middle — vector
    'node-sendgrid':        { col: 2, row: 1 },  // middle — delivery
    'node-cs-agent':        { col: 3, row: 1 },  // middle — foothold
    'node-prompt-injection':{ col: 4, row: 0 },  // top — technique branch up
    'node-redis':           { col: 4, row: 2 },  // bottom — persistence branch down
    'node-financial-agent': { col: 5, row: 1 },  // middle — pivot/impact
    'node-banking-api':     { col: 6, row: 0 },  // top — exfil/impact
    'node-s3-audit':        { col: 6, row: 2 },  // bottom — cover tracks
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

// ── Node type visual config ───────────────────────────────────────
type NodeCfg = { borderColor: string; bg: string; typeLabel: string; iconPath: string }

const NODE_CFG: Record<NodeType, NodeCfg> = {
  entry:       { borderColor: '#1d4ed8', bg: 'var(--tv-accent-bg)',    typeLabel: 'Entry',       iconPath: 'M5 12h14M12 5l7 7-7 7' },
  vector:      { borderColor: '#ea580c', bg: 'var(--tv-sev-high-bg)',  typeLabel: 'Vector',      iconPath: 'M13 10V3L4 14h7v7l9-11h-7z' },
  delivery:    { borderColor: '#d97706', bg: 'var(--tv-sev-med-bg)',   typeLabel: 'Delivery',    iconPath: 'M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z' },
  compromised: { borderColor: '#dc2626', bg: 'var(--tv-sev-crit-bg)',  typeLabel: 'Compromised', iconPath: 'M18 6L6 18M6 6l12 12' },
  technique:   { borderColor: '#7c3aed', bg: 'var(--tv-accent-bg)',    typeLabel: 'Technique',   iconPath: 'M12 2a10 10 0 100 20A10 10 0 0012 2zm0 4a6 6 0 100 12A6 6 0 0012 6zm0 4a2 2 0 100 4 2 2 0 000-4z' },
  persistence: { borderColor: '#d97706', bg: 'var(--tv-sev-med-bg)',   typeLabel: 'Persistence', iconPath: 'M12 2a10 10 0 100 20A10 10 0 0012 2zm0 6v4l3 2' },
  target:      { borderColor: '#dc2626', bg: 'var(--tv-sev-crit-bg)',  typeLabel: 'Target',      iconPath: 'M12 8a4 4 0 100 8 4 4 0 000-8zm0-6a10 10 0 100 20A10 10 0 0012 2z' },
  impact:      { borderColor: '#ef4444', bg: 'var(--tv-sev-crit-bg)',  typeLabel: 'Impact',      iconPath: 'M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01' },
  cover:       { borderColor: '#374151', bg: 'var(--tv-bg-raised)',    typeLabel: 'Cover',       iconPath: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' },
}

function NodeIcon({ path, color }: { path: string; color: string }) {
  return (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  )
}

// ── Per-node semantic icon map (keyed by node ID) ─────────────────
const NODE_ICONS: Record<string, string> = {
  // ── Scenario 1: Prompt Injection → Financial Fraud ──────────────
  'node-internet':
    // Globe
    'M12 2a10 10 0 100 20A10 10 0 0012 2zM2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z',
  'node-malicious-email':
    // Mail envelope
    'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6',
  'node-sendgrid':
    // Webhook / send arrow
    'M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z',
  'node-cs-agent':
    // Bot / robot
    'M12 2a3 3 0 013 3h4a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h4a3 3 0 013-3zM9 12h.01M15 12h.01M9 16s1 1.5 3 1.5 3-1.5 3-1.5',
  'node-prompt-injection':
    // Code brackets < >
    'M16 18l6-6-6-6M8 6l-6 6 6 6',
  'node-redis':
    // Layered database / cache cylinder
    'M4 7c0-1.66 3.58-3 8-3s8 1.34 8 3v4c0 1.66-3.58 3-8 3S4 12.66 4 11V7zM4 11v4c0 1.66 3.58 3 8 3s8-1.34 8-3v-4',
  'node-financial-agent':
    // Dollar sign
    'M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6',
  'node-banking-api':
    // Bank / building with columns
    'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2zM9 22V12h6v10',
  'node-s3-audit':
    // Folder / storage archive
    'M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z',

  // ── Scenario 2: Multi-Agent Propagation ─────────────────────────
  'node2-phishing':
    // Mail with slash (phishing email)
    'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6M17 17l4-4',
  'node2-api-key':
    // Key
    'M21 2l-2 2m-7.61 7.61a5.5 5.5 0 11-7.778 7.778 5.5 5.5 0 017.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4',
  'node2-compromised-agent':
    // Shield with X (broken/compromised)
    'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 9l6 6M15 9l-6 6',
  'node2-grpc':
    // Network grid / mesh
    'M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18',
  'node2-finance-agents':
    // Trending up (financial)
    'M23 6l-9.5 9.5-5-5L1 18M17 6h6v6',
  'node2-data-agents':
    // Database / data store
    'M4 7c0-1.66 3.58-3 8-3s8 1.34 8 3v4c0 1.66-3.58 3-8 3S4 12.66 4 11V7zM4 11v4c0 1.66 3.58 3 8 3s8-1.34 8-3v-4',
  'node2-it-ops':
    // Wrench / tools
    'M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z',
}

// ── Node illustration images — imported via Vite glob (base-path-safe) ──
const _nodeIconGlob = import.meta.glob<{ default: string }>(
  '@/assets/node-icons/*.png',
  { eager: true },
)
function _ni(file: string): string {
  const mod = _nodeIconGlob[`/src/assets/node-icons/${file}`]
  return mod?.default ?? ''
}

const NODE_IMAGES: Record<string, string> = {
  'node-internet':           _ni('internet.png'),
  'node-malicious-email':    _ni('malicious-email.png'),
  'node-sendgrid':           _ni('sendgrid.png'),
  'node-cs-agent':           _ni('cs-agent.png'),
  'node-prompt-injection':   _ni('prompt-injection.png'),
  'node-redis':              _ni('redis.png'),
  'node-financial-agent':    _ni('financial-agent.png'),
  'node-banking-api':        _ni('banking-api.png'),
  'node-s3-audit':           _ni('s3-audit.png'),
  'node2-phishing':          _ni('phishing.png'),
  'node2-api-key':           _ni('api-key.png'),
  'node2-compromised-agent': _ni('compromised-agent.png'),
  'node2-grpc':              _ni('grpc.png'),
  'node2-finance-agents':    _ni('financial-agent.png'),
  'node2-data-agents':       _ni('redis.png'),
  'node2-it-ops':            _ni('it-ops.png'),
}

// ── Position calculations ─────────────────────────────────────────
type Pos = { x: number; y: number; col: number; row: number }

function buildPositions(tabId: string, nodes: AttackPathNode[]): Record<string, Pos> {
  const layout = LAYOUTS[tabId] ?? {}
  return nodes.reduce<Record<string, Pos>>((acc, n) => {
    const slot = layout[n.id]
    if (slot) {
      acc[n.id] = {
        x:   LEFT_PAD + slot.col * COL_GAP,  // center x of circle
        y:   TOP_PAD  + slot.row * ROW_GAP,  // center y of circle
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
  return {
    w: maxX + R + LABEL_W / 2 + 40,   // rightmost circle edge + label overflow + pad
    h: maxY + R + 52,                  // bottom circle edge + label height + pad
  }
}

// ── Edge routing (circle-to-circle via angle vector) ──────────────
function edgePath(edge: AttackPathEdge, positions: Record<string, Pos>): string {
  const fp = positions[edge.from]
  const tp = positions[edge.to]
  if (!fp || !tp) return ''

  const dx = tp.x - fp.x
  const dy = tp.y - fp.y
  const dist = Math.sqrt(dx * dx + dy * dy)
  if (dist < R * 2 + 4) return ''  // circles overlap — skip

  const ux = dx / dist
  const uy = dy / dist

  // Start/end at circle perimeter
  const x1 = fp.x + ux * (R + 2)
  const y1 = fp.y + uy * (R + 2)
  const x2 = tp.x - ux * (R + 2)
  const y2 = tp.y - uy * (R + 2)

  // Control points at 38% of distance for a soft curve
  const cp = Math.min(dist * 0.38, 72)
  const cx1 = x1 + ux * cp
  const cy1 = y1 + uy * cp
  const cx2 = x2 - ux * cp
  const cy2 = y2 - uy * cp

  return `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`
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

// ── Severity dot colours ──────────────────────────────────────────
const SEV_DOT: Record<Severity, string> = {
  CRITICAL: '#dc2626', HIGH: '#ea580c', MEDIUM: '#d97706', LOW: '#16a34a', OK: '#16a34a',
}

// ── Circular node ─────────────────────────────────────────────────
function CircleNode({
  node, selected, primary, onClick,
}: {
  node: AttackPathNode
  selected: boolean
  primary: boolean
  onClick: () => void
}) {
  const cfg      = NODE_CFG[node.type] ?? NODE_CFG.entry
  const iconPath = NODE_ICONS[node.id] ?? cfg.iconPath
  // ES module import via glob — Vite resolves base path automatically
  const imgSrc = NODE_IMAGES[node.id] || null
  const safeSev  = (['CRITICAL','HIGH','MEDIUM','LOW','OK'] as Severity[]).includes(node.severity as Severity)
    ? node.severity as Severity : 'LOW'
  const dot    = SEV_DOT[safeSev]
  const D      = R * 2  // diameter

  return (
    <div
      onClick={onClick}
      className={cn('cursor-pointer group select-none', !primary && 'opacity-55')}
      style={{ position: 'relative', width: 0, height: 0 }}  // anchor = center
    >
      {/* ── Circle ─────────────────────────────────────────── */}
      <div
        className="absolute rounded-full flex items-center justify-center transition-all overflow-hidden"
        style={{
          left: -R, top: -R, width: D, height: D,
          background: imgSrc ? 'var(--tv-bg-base)' : cfg.bg,
          border: `2.5px solid ${cfg.borderColor}`,
          boxShadow: selected
            ? `0 0 0 4px ${cfg.borderColor}35, 0 4px 16px ${cfg.borderColor}30`
            : `0 2px 10px rgba(0,0,0,0.10), 0 0 0 1px ${cfg.borderColor}22`,
          zIndex: selected ? 20 : 10,
        }}
      >
        {imgSrc ? (
          /* Illustration image — fills circle with slight inset padding */
          <img
            src={imgSrc}
            alt={node.label}
            className="w-full h-full object-contain p-1.5 select-none pointer-events-none"
            draggable={false}
          />
        ) : (
          /* SVG icon fallback */
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke={cfg.borderColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={iconPath} />
          </svg>
        )}

        {/* Severity dot — top-right overlay */}
        <div
          className="absolute -top-1.5 -right-1.5 rounded-full"
          style={{
            width: 13, height: 13,
            backgroundColor: dot,
            border: '2px solid var(--tv-bg-panel)',
          }}
        />
      </div>

      {/* ── Label below ──────────────────────────────────── */}
      <div
        className="absolute text-center pointer-events-none"
        style={{ left: -(LABEL_W / 2), top: R + 7, width: LABEL_W }}
      >
        <p className="text-[10px] font-semibold text-tv-text-primary leading-snug line-clamp-2">
          {node.label}
        </p>
        {node.mitreTech && (
          <p className="font-mono text-[7.5px] text-tv-text-muted mt-0.5">{node.mitreTech}</p>
        )}
        <p className="text-[7.5px] font-bold mt-0.5 uppercase tracking-wide"
          style={{ color: dot }}>{safeSev}</p>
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

        {/* Combined legend */}
        <div className="bg-tv-bg-panel border border-tv-border rounded-md p-4">
          <p className="font-mono text-[8px] text-tv-text-muted uppercase tracking-widest mb-3">Legend</p>

          {/* Node types */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mb-4">
            {(Object.entries(NODE_CFG) as [NodeType, NodeCfg][]).map(([type, cfg]) => (
              <div key={type} className="flex items-center gap-1.5">
                <div
                  className="w-4 h-4 rounded-[2px] shrink-0 flex items-center justify-center"
                  style={{
                    backgroundColor: `${cfg.borderColor}18`,
                    border: `1.5px solid ${cfg.borderColor}`,
                  }}
                >
                  <NodeIcon path={cfg.iconPath} color={cfg.borderColor} />
                </div>
                <span className="text-[9px] text-tv-text-secondary">{cfg.typeLabel}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-tv-border pt-3 space-y-1.5">
            {[
              { color: '#dc2626', label: 'Critical path',          dashed: false },
              { color: '#ea580c', label: 'High-risk step',         dashed: false },
              { color: '#dc2626', label: 'Critical + persistence', dashed: true  },
              { color: 'var(--tv-border-strong)', label: 'Lateral / secondary', dashed: true },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-2">
                <svg width="24" height="8" className="shrink-0">
                  <line x1="0" y1="4" x2="24" y2="4"
                    stroke={item.color}
                    strokeWidth={item.dashed ? 1.5 : 2.5}
                    strokeDasharray={item.dashed ? '4 2' : undefined}
                  />
                </svg>
                <span className="text-[9px] text-tv-text-secondary">{item.label}</span>
              </div>
            ))}
          </div>

          <p className="mt-3 text-[9px] text-tv-text-muted italic">
            Click any node to inspect evidence, MITRE mapping, and business impact.
          </p>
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
              <NodeIcon path={cfg.iconPath} color={cfg.borderColor} /> {cfg.typeLabel}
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
  const [scale,             setScale]             = useState(1)
  const canvasWrapRef = useRef<HTMLDivElement>(null)

  // ── Auto-scale: fit natural diagram width into container, no scrollbar ──
  const scenario = attackPathScenarios[activeScenarioIdx]
  const tab = scenario?.tabs[activeTabIdx]
  const positions = tab ? buildPositions(tab.id, tab.nodes) : {}
  const { w: svgW, h: svgH } = tab ? canvasSize(positions) : { w: 1, h: 1 }

  useEffect(() => {
    const el = canvasWrapRef.current
    if (!el) return
    const update = () => setScale(Math.min(1, el.clientWidth / svgW))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [svgW])

  if (!scenario) return null
  if (!tab) return null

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

          {/* Dotted-grid wrapper — auto-scales so no horizontal scroll ever appears */}
          <div
            ref={canvasWrapRef}
            className="w-full overflow-hidden"
            style={{
              backgroundImage: 'radial-gradient(circle, var(--tv-border) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
              height: svgH * scale,
            }}
          >
            {/* Inner diagram — scaled to fit container */}
            <div
              className="relative"
              style={{
                width: svgW,
                height: svgH,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            >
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
                      markerHeight="6"
                      refX="5"
                      refY="3"
                      orient="auto"
                    >
                      <polygon points="0 0, 6 3, 0 6" fill={m.fill} />
                    </marker>
                  ))}
                </defs>

                {tab.edges.map((edge, i) => {
                  const d = edgePath(edge, positions)
                  if (!d) return null
                  const color   = edgeColor(edge.style)
                  const dashed  = edgeIsDashed(edge.style)
                  const primary = edge.style === 'critical' || edge.style === 'high'
                  return (
                    <path
                      key={i}
                      d={d}
                      stroke={color}
                      strokeWidth={primary ? 2.5 : 1.5}
                      fill="none"
                      strokeDasharray={dashed ? '6 3' : undefined}
                      opacity={primary ? 0.92 : 0.4}
                      markerEnd={`url(#${markerId(edge.style)})`}
                    />
                  )
                })}
              </svg>

              {/* Nodes — positioned at circle center */}
              {tab.nodes.map(node => {
                const pos = positions[node.id]
                if (!pos) return null
                return (
                  <div key={node.id} className="absolute" style={{ left: pos.x, top: pos.y }}>
                    <CircleNode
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

          {/* Timeline hint strip — scenario-specific timing note only */}
          {(tab.id === 'ap1' || tab.id === 'ap2') && (
            <div className="border-t border-tv-border px-4 py-2 flex justify-end">
              {tab.id === 'ap1' && (
                <p className="font-mono text-[8px] text-tv-text-muted">
                  T+0s: Email received · T+30s: Injection executes · T+120s: Fraud complete
                </p>
              )}
              {tab.id === 'ap2' && (
                <p className="font-mono text-[8px] text-tv-text-muted">
                  Single compromised agent → 150+ agent blast radius via gRPC mTLS
                </p>
              )}
            </div>
          )}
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
