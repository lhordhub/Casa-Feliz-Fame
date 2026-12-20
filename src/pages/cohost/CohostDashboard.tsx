import OverviewPanel from '../../components/dashboard/OverviewPanel'
import DashboardShell from '../../components/DashboardShell'
import { staffNav } from '../../lib/staffNav'

export default function CohostDashboard() {
  return (
    <DashboardShell title="Co-host dashboard" nav={staffNav('co_host')}>
      <OverviewPanel base="/cohost" showRevenue={false} />
    </DashboardShell>
  )
}
