import { Navigate, Route, Routes } from 'react-router-dom'
import OnboardingRoute from './components/OnboardingRoute'
import ProtectedRoute from './components/ProtectedRoute'
import PublicOnlyRoute from './components/PublicOnlyRoute'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import CohostDashboard from './pages/cohost/CohostDashboard'
import GuestHome from './pages/guest/GuestHome'
import Welcome from './pages/guest/Welcome'
import HomePage from './pages/public/HomePage'
import SuperhostDashboard from './pages/superhost/SuperhostDashboard'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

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

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
