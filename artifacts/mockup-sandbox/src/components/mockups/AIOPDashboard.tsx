import { DashboardProvider } from '../../store/DashboardStore'
import { AppShell } from '../dashboard/Layout'
import { FindingDetailModal, NodeEvidenceDrawer } from '../dashboard/FindingModal'
import { GlobalSearch } from '../dashboard/GlobalSearch'
import { OverviewSection } from '../dashboard/sections/Overview'
import { MITRESection } from '../dashboard/sections/MITREMap'
import { AttackPathSection } from '../dashboard/sections/AttackPath'
import { KillChainSection } from '../dashboard/sections/KillChain'
import { FindingsSection } from '../dashboard/sections/Findings'
import { RiskMatrixSection } from '../dashboard/sections/RiskMatrix'
import { AIRiskSection } from '../dashboard/sections/AIRisk'
import { ComponentSection } from '../dashboard/sections/Components'
import { RecommendationsSection } from '../dashboard/sections/Recommendations'
import { ComplianceSection } from '../dashboard/sections/Compliance'
import { ActionPlanPanel } from '../dashboard/sections/ActionPlan'
import { Divider } from '../dashboard/Primitives'

function Dashboard() {
  return (
    <>
    <AppShell>
      <OverviewSection />
      <Divider />
      <MITRESection />
      <Divider />
      <AttackPathSection />
      <Divider />
      <KillChainSection />
      <Divider />
      <FindingsSection />
      <Divider />
      <RiskMatrixSection />
      <Divider />
      <AIRiskSection />
      <Divider />
      <ComponentSection />
      <Divider />
      <RecommendationsSection />
      <Divider />
      <ComplianceSection />

      {/* Global Overlays */}
      <FindingDetailModal />
      <NodeEvidenceDrawer />
      <GlobalSearch />
    </AppShell>

    {/* Action Plan right panel — outside AppShell so it overlays without layout shift */}
    <ActionPlanPanel />
    </>
  )
}

export default function AIOPDashboard() {
  return (
    <DashboardProvider>
      <Dashboard />
    </DashboardProvider>
  )
}
