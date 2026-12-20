import OverviewPanel from '../../components/dashboard/OverviewPanel'
import DashboardShell from '../../components/DashboardShell'
import { staffNav } from '../../lib/staffNav'

export default function SuperhostDashboard() {
  return (
    <DashboardShell title="Superhost dashboard" nav={staffNav('superhost')}>
      <OverviewPanel base="/superhost" showRevenue />
    </DashboardShell>
  )
}
