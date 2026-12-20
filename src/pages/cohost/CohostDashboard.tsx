import DashboardShell from '../../components/DashboardShell'
import PasskeyCard from '../../components/PasskeyCard'
import SignInDetailsCard from '../../components/SignInDetailsCard'
import { useAuth } from '../../context/useAuth'
import { staffNav } from '../../lib/staffNav'

export default function CohostDashboard() {
  const { profile } = useAuth()

  return (
    <DashboardShell title="Co-host dashboard" nav={staffNav('co_host')}>
      <div className="rounded-2xl border border-champagne bg-white/60 p-6">
        <p className="text-sm text-charcoal/70">
          Signed in as {profile?.email}. Booking approvals, payment verification and the QR
          scanner are built in later steps.
        </p>
      </div>
      <div className="mt-6 space-y-6">
        <SignInDetailsCard />
        <PasskeyCard />
      </div>
    </DashboardShell>
  )
}
