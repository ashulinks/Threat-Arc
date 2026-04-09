import reportJson from '../data/aiop-report-data.json'
import type {
  Finding, MitreTactic, AttackPathScenario, KillChainPhase,
  DomainScorecard, KPIField, RiskMatrixRow, AIRiskDomain,
  ArchComponent, Recommendation, CompliancePostureItem,
  ComplianceControlItem, ComplianceGapRow, Severity
} from '../types'

export interface ReportData {
  overview: {
    project: string
    applicationType: string
    agentsDeployed: string
    revenueImpact: string
    downtimeCost: string
    assessmentDate: string
    overallRisk: Severity
    businessCriticality?: string
    complianceRequirements?: string[]
    alertBanner: { title: string; description: string; severity: Severity }
  }
  riskStory: {
    headline: string
    topRisk: string
    keyMetrics: Record<string, string>
  }
  kpis: KPIField[]
  domainScorecards: DomainScorecard[]
  mitreTactics: MitreTactic[]
  attackPathScenarios: AttackPathScenario[]
  killChain: {
    scenario: string
    severity: Severity
    impactEstimate: string
    clientsAtRisk: number
    detectionWindow: string
    sourceDocs: string[]
    phases: KillChainPhase[]
  }
  findings: Finding[]
  riskMatrixRows: RiskMatrixRow[]
  aiRiskDomains: AIRiskDomain[]
  archComponents: ArchComponent[]
  recommendations: Recommendation[]
  compliancePosture: CompliancePostureItem[]
  complianceControls: ComplianceControlItem[]
  complianceGaps: ComplianceGapRow[]
  actionPlanPreloaded: string[]
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const raw = reportJson as any

export function getReportData(): ReportData {
  return {
    overview: raw.overview,
    riskStory: raw.riskStory,
    kpis: raw.kpis.fields,
    domainScorecards: raw.domainScorecards.domains,
    mitreTactics: raw.mitreCoverage.tactics,
    attackPathScenarios: raw.attackPaths.scenarios,
    killChain: raw.killChain,
    findings: raw.findings.items,
    riskMatrixRows: raw.riskMatrix.rows,
    aiRiskDomains: raw.aiRiskAssessment.domains,
    archComponents: raw.componentAnalysis.components,
    recommendations: raw.recommendations.items,
    compliancePosture: raw.complianceMapping.postureItems,
    complianceControls: raw.complianceMapping.controlsStatus,
    complianceGaps: raw.complianceMapping.gapTable,
    actionPlanPreloaded: raw.actionPlan.preloadedItems,
  }
}

export const REPORT = getReportData()

// Return the report-authoritative KPI value for headline counts.
// Uses displayedValue when set (matches report narrative), else value.
export function getKPIValue(key: string): number | string | undefined {
  const kpi = raw.kpis.fields.find((k: { key: string }) => k.key === key)
  if (!kpi) return undefined
  return kpi.displayedValue !== undefined ? kpi.displayedValue : kpi.value
}

export function getFindingById(id: string): Finding | undefined {
  return REPORT.findings.find(f => f.id === id)
}

export function buildFindingIndex(): Map<string, Finding> {
  return new Map(REPORT.findings.map(f => [f.id, f]))
}

export function getDistinctTactics(): string[] {
  return [...new Set(REPORT.findings.map(f => f.tactic))].sort()
}

export function getDistinctOwners(): string[] {
  return [...new Set(REPORT.findings.map(f => f.owner))].sort()
}
