import DashboardShell from '../../components/DashboardShell'
import PasskeyCard from '../../components/PasskeyCard'
import SignInDetailsCard from '../../components/SignInDetailsCard'
import { useAuth } from '../../context/useAuth'

export default function GuestHome() {
  const { profile } = useAuth()

  return (
    <DashboardShell title="My bookings">
      <div className="rounded-2xl border border-champagne bg-white/60 p-6">
        <p className="text-sm text-charcoal/70">
          Signed in as {profile?.email}. Booking history, QR codes and cancellations are built in
          later steps.
        </p>
      </div>
      <div className="mt-6 space-y-6">
        <SignInDetailsCard />
        <PasskeyCard />
      </div>
    </DashboardShell>
  )
}
