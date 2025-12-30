import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import Layout from '@/components/Layout'
import Login from '@/pages/Login'
import Dashboard from '@/pages/Dashboard'
import Users from '@/pages/Users'
import Tutors from '@/pages/Tutors'
import Courses from '@/pages/Courses'
import Advertisements from '@/pages/Advertisements'
import Announcements from '@/pages/Announcements'
import Analytics from '@/pages/Analytics'
import AuditLogs from '@/pages/AuditLogs'
import Settings from '@/pages/Settings'

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/dashboard" />} />
      
      {/* Protected routes */}
      <Route element={isAuthenticated ? <Layout /> : <Navigate to="/login" />}>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/users" element={<Users />} />
        <Route path="/tutors" element={<Tutors />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/advertisements" element={<Advertisements />} />
        <Route path="/announcements" element={<Announcements />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/audit-logs" element={<AuditLogs />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}

export default App