import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { 
  MdDashboard, 
  MdPeople, 
  MdSchool, 
  MdLibraryBooks, 
  MdCampaign, 
  MdAnnouncement,
  MdAnalytics,
  MdHistory,
  MdSettings,
  MdLogout,
  MdNotifications,
  MdSearch
} from 'react-icons/md'

const Layout = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: MdDashboard, color: 'text-blue-500' },
    { name: 'Users', href: '/users', icon: MdPeople, color: 'text-emerald-500' },
    { name: 'Tutors', href: '/tutors', icon: MdSchool, color: 'text-purple-500' },
    { name: 'Courses', href: '/courses', icon: MdLibraryBooks, color: 'text-orange-500' },
    { name: 'Advertisements', href: '/advertisements', icon: MdCampaign, color: 'text-pink-500' },
    { name: 'Announcements', href: '/announcements', icon: MdAnnouncement, color: 'text-cyan-500' },
    { name: 'Analytics', href: '/analytics', icon: MdAnalytics, color: 'text-indigo-500' },
    { name: 'Audit Logs', href: '/audit-logs', icon: MdHistory, color: 'text-slate-500' },
    { name: 'Settings', href: '/settings', icon: MdSettings, color: 'text-slate-600' },
  ]

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 z-50 w-64 bg-slate-800 shadow-xl transition-all duration-300">
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center px-6 border-b border-slate-700/50">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                <span className="text-xl font-bold text-white">L</span>
              </div>
              <div>
                <h1 className="text-base font-bold text-white">LEM Admin</h1>
                <p className="text-xs text-slate-400">Control Panel</p>
              </div>
            </div>
          </div>

          {/* User info */}
          <div className="px-4 py-4 border-b border-slate-700/50">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-700/50 hover:bg-slate-700 transition-colors cursor-pointer">
              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-semibold text-sm shadow-md">
                {user?.first_name?.[0]}{user?.last_name?.[0]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-white truncate">
                  {user?.first_name} {user?.last_name}
                </div>
                <div className="text-xs text-slate-400">Administrator</div>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 p-3 overflow-y-auto custom-scrollbar">
            <div className="px-3 mb-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Main Menu
            </div>
            {navigation.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href)
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                    active
                      ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                      : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  <Icon className={`text-lg flex-shrink-0 transition-transform group-hover:scale-110 ${
                    active ? 'text-white' : item.color
                  }`} />
                  <span className="flex-1">{item.name}</span>
                  {active && (
                    <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></div>
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Logout */}
          <div className="p-3 border-t border-slate-700/50">
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-red-500/10 hover:text-red-400 transition-all duration-200 border border-transparent hover:border-red-500/20"
            >
              <MdLogout className="text-lg" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="pl-64 transition-all duration-300">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-40 px-8 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-4 flex-1">
            <h2 className="text-lg font-semibold text-slate-900">
              {navigation.find(n => isActive(n.href))?.name || 'Dashboard'}
            </h2>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Search */}
            <div className="relative hidden md:block">
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
              <input
                type="text"
                placeholder="Search..."
                className="pl-10 pr-4 py-2 w-64 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50"
              />
            </div>

            {/* Notifications */}
            <button className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors">
              <MdNotifications className="text-xl" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white"></span>
            </button>

            {/* Date */}
            <div className="hidden lg:block text-sm text-slate-600 border-l border-slate-200 pl-4">
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'short', 
                year: 'numeric', 
                month: 'short', 
                day: 'numeric' 
              })}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-8 max-w-7xl mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default Layout