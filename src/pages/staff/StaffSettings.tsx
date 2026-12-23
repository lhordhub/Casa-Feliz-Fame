import AvatarCard from '../../components/AvatarCard'
import DashboardShell from '../../components/DashboardShell'
import GoogleAccountsCard from '../../components/GoogleAccountsCard'
import PasskeyCard from '../../components/PasskeyCard'
import SignInDetailsCard from '../../components/SignInDetailsCard'
import { useAuth } from '../../context/useAuth'
import { staffNav } from '../../lib/staffNav'

export default function StaffSettings() {
  const { profile } = useAuth()

  return (
    <DashboardShell title="Settings" nav={staffNav(profile?.role ?? 'co_host')}>
      <div className="space-y-6">
        <AvatarCard />
        <SignInDetailsCard />
        <GoogleAccountsCard />
        <PasskeyCard />
      </div>
    </DashboardShell>
  )
}
