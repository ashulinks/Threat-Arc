export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'OK'
export type Priority = 'P0' | 'P1' | 'P2'
export type UserMode = 'executive' | 'analyst'
export type SortDirection = 'asc' | 'desc'
export type SortField = 'id' | 'title' | 'tactic' | 'technique' | 'severity' | 'score' | 'owner' | 'timeline'

export interface Finding {
  id: string
  title: string
  tactic: string
  technique: string
  severity: Severity
  likelihood: number
  impact: number
  score: number
  priority: Priority
  owner: string
  timeline: string
  sourceDoc: string
  evidence: string
  businessImpact: string
  mitigationSteps: string[]
  linkedRecommendations: string[]
  linkedCompliance: string[]
  linkedAttackPathNodes: string[]
}

export interface MitreTechnique {
  id: string
  name: string
  severity: Severity
  score: number
  scoreMax: number
  linkedFindingIds: string[]
}

export interface MitreTactic {
  id: string
  name: string
  techniques: MitreTechnique[]
}

export type NodeType = 'entry' | 'vector' | 'delivery' | 'compromised' | 'technique' | 'persistence' | 'target' | 'impact' | 'cover'
export type EdgeStyle = 'critical' | 'high' | 'dashed' | 'critical-dashed'

export interface AttackPathNode {
  id: string
  label: string
  type: NodeType
  severity: Severity
  evidence: string
  impact: string
  mitreTech: string | null
  sourceDoc: string
}

export interface AttackPathEdge {
  from: string
  to: string
  style: EdgeStyle
}

export interface AttackPathTab {
  id: string
  label: string
  nodes: AttackPathNode[]
  edges: AttackPathEdge[]
}

export interface AttackPathScenario {
  id: string
  label: string
  subtitle: string
  severity: Severity
  score: number
  scoreMax: number
  tabs: AttackPathTab[]
}

export interface KillChainPhase {
  phase: string
  detail: string
  sourceDoc: string
  timeWindow: string
  windowSeverity: Severity
}

export interface DomainScorecard {
  id: string
  name: string
  score: number
  scoreMax: number
  grade: string
  severity: Severity
  issuesSummary: string
  trend: string
  trendValue: number | null
}

export interface KPIField {
  key: string
  label: string
  value: number | string
  displayedValue?: number | string
  severity?: Severity
  type: string
  audience: string
}

export interface RiskMatrixCell {
  severity: Severity
  count: number
}

export interface RiskMatrixRow {
  asset: string
  assetDetail: string
  cells: RiskMatrixCell[]
}

export interface AIRiskItem {
  label: string
  priority: Priority
  likelihood: number
  impact: number
  score: number
  severity: Severity
  linkedFindingId: string | null
  _gap?: string
}

export interface AIRiskDomain {
  id: string
  title: string
  grade: Severity
  findingCount: number
  items: AIRiskItem[]
}

export interface ComponentThreat {
  label: string
  severity: Severity
}

export interface ArchComponent {
  id: string
  title: string
  severity: Severity
  sourceDoc: string
  evidence: string
  threats: ComponentThreat[]
  mitigation: string
}

export interface Recommendation {
  id: string
  title: string
  priority: Priority
  timeline: string
  owner: string
  riskReductionPct: number
  linkedFindingIds: string[]
  steps: string[]
}

export type ComplianceStatus = 'NOT STARTED' | 'IN PROGRESS' | 'IMPLEMENTED' | 'PARTIAL' | 'GAPS' | 'AT RISK'

export interface CompliancePostureItem {
  framework: string
  status: ComplianceStatus
  statusDetail: string | null
  completionPct: number
  severity: Severity
}

export interface ComplianceControlItem {
  control: string
  status: ComplianceStatus
  completionPct: number
  severity: Severity
}

export interface ComplianceGapRow {
  findingId: string
  findingTitle: string
  complianceRequirement: string
  gapDescription: string
  requiredEvidence: string
  timeline: string
  severity: Severity
}

export interface ActionPlanItem {
  findingId: string
  assignee: string
  dueDate: string
  status: 'Open' | 'In Progress' | 'Complete' | 'Deferred'
  notes: string
}

export interface FindingFilters {
  severity: Severity[]
  tactic: string
  owner: string
  priority: Priority[]
  search: string
}

export interface DashboardState {
  mode: UserMode
  activeSection: string
  searchOpen: boolean
  searchQuery: string
  selectedFindingId: string | null
  activeNodeId: string | null
  activeAttackPathTab: string
  activeRecTab: Priority
  findingFilters: FindingFilters
  findingSort: { field: SortField; direction: SortDirection }
  mitreFilter: string[]
  matrixSelection: { asset: string; severity: string } | null
  actionPlan: Record<string, ActionPlanItem>
  actionPlanPanelOpen: boolean
}
