import { Navigate, Route, Routes } from 'react-router-dom'
import OnboardingRoute from './components/OnboardingRoute'
import ProtectedRoute from './components/ProtectedRoute'
import PublicOnlyRoute from './components/PublicOnlyRoute'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import CohostDashboard from './pages/cohost/CohostDashboard'
import BookingDetails from './pages/guest/BookingDetails'
import GuestHome from './pages/guest/GuestHome'
import GuestProfile from './pages/guest/GuestProfile'
import Welcome from './pages/guest/Welcome'
import BookingPage from './pages/public/BookingPage'
import HomePage from './pages/public/HomePage'
import PropertyPage from './pages/public/PropertyPage'
import ScanCheckIn from './pages/staff/ScanCheckIn'
import StaffBookings from './pages/staff/StaffBookings'
import PaymentAccounts from './pages/superhost/PaymentAccounts'
import SuperhostDashboard from './pages/superhost/SuperhostDashboard'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/property" element={<PropertyPage />} />
      <Route
        path="/book"
        element={
          <ProtectedRoute allowedRoles={['guest']}>
            <BookingPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <Login />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <Register />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/welcome"
        element={
          <OnboardingRoute>
            <Welcome />
          </OnboardingRoute>
        }
      />

      <Route
        path="/guest"
        element={
          <ProtectedRoute allowedRoles={['guest']}>
            <GuestHome />
          </ProtectedRoute>
        }
      />
      <Route
        path="/guest/bookings/:id"
        element={
          <ProtectedRoute allowedRoles={['guest']}>
            <BookingDetails />
          </ProtectedRoute>
        }
      />
      <Route
        path="/guest/profile"
        element={
          <ProtectedRoute allowedRoles={['guest']}>
            <GuestProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/superhost"
        element={
          <ProtectedRoute allowedRoles={['superhost']}>
            <SuperhostDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/cohost"
        element={
          <ProtectedRoute allowedRoles={['co_host', 'superhost']}>
            <CohostDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/superhost/bookings"
        element={
          <ProtectedRoute allowedRoles={['superhost']}>
            <StaffBookings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/superhost/payment-accounts"
        element={
          <ProtectedRoute allowedRoles={['superhost']}>
            <PaymentAccounts />
          </ProtectedRoute>
        }
      />
      <Route
        path="/cohost/bookings"
        element={
          <ProtectedRoute allowedRoles={['co_host', 'superhost']}>
            <StaffBookings />
          </ProtectedRoute>
        }
      />

      <Route
        path="/superhost/scan"
        element={
          <ProtectedRoute allowedRoles={['superhost']}>
            <ScanCheckIn />
          </ProtectedRoute>
        }
      />
      <Route
        path="/cohost/scan"
        element={
          <ProtectedRoute allowedRoles={['co_host', 'superhost']}>
            <ScanCheckIn />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
