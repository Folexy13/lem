import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'

const TutorLayout = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navigation = [
    { name: 'Dashboard', href: '/tutor/dashboard', icon: '📊' },
    { name: 'My Courses', href: '/tutor/courses', icon: '📚' },
    { name: 'Earnings', href: '/tutor/earnings', icon: '💰' },
    { name: 'Profile', href: '/tutor/profile', icon: '👤' },
  ]

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg">
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center justify-center border-b">
            <h1 className="text-xl font-bold text-primary-600">Tutor Portal</h1>
          </div>

          {/* User info */}
          <div className="border-b p-4">
            <div className="text-sm text-gray-600">Welcome back,</div>
            <div className="font-semibold text-gray-900">
              {user?.first_name} {user?.last_name}
            </div>
            <div className="text-xs text-gray-500">{user?.email}</div>
            {user?.tutor_profile && !user.tutor_profile.is_approved && (
              <div className="mt-2 rounded bg-yellow-100 px-2 py-1 text-xs text-yellow-800">
                Pending Approval
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 p-4">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive(item.href)
                    ? 'bg-primary-50 text-primary-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span className="mr-3 text-lg">{item.icon}</span>
                {item.name}
              </Link>
            ))}
            
            {/* Create Course Button */}
            <Link
              to="/tutor/courses/create"
              className="mt-4 flex items-center justify-center rounded-lg bg-primary-600 px-3 py-2 text-sm font-medium text-white hover:bg-primary-700"
            >
              <span className="mr-2">➕</span>
              Create Course
            </Link>
          </nav>

          {/* Logout */}
          <div className="border-t p-4">
            <button
              onClick={handleLogout}
              className="flex w-full items-center rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              <span className="mr-3 text-lg">🚪</span>
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="pl-64">
        <main className="p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default TutorLayout