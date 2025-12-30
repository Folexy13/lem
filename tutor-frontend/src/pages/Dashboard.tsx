import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from '@/services/api'
import { 
  BookOpenIcon, 
  UserGroupIcon, 
  CurrencyDollarIcon,
  StarIcon 
} from '@heroicons/react/24/outline'

const Dashboard = () => {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.getStats,
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    )
  }

  const dashboardData = stats?.data || {}

  const statCards = [
    {
      title: 'Total Courses',
      value: dashboardData.total_courses || 0,
      icon: BookOpenIcon,
      color: 'bg-blue-500',
    },
    {
      title: 'Total Students',
      value: dashboardData.total_students || 0,
      icon: UserGroupIcon,
      color: 'bg-green-500',
    },
    {
      title: 'Total Earnings',
      value: `$${(dashboardData.total_earnings || 0).toFixed(2)}`,
      icon: CurrencyDollarIcon,
      color: 'bg-purple-500',
    },
    {
      title: 'Average Rating',
      value: (dashboardData.average_rating || 0).toFixed(1),
      icon: StarIcon,
      color: 'bg-yellow-500',
    },
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
      
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.title} className="card">
              <div className="flex items-center">
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-600">{stat.title}</p>
                  <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Quick Actions */}
      <div className="card mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a href="/courses/create" className="btn-primary text-center">
            Create New Course
          </a>
          <a href="/courses" className="btn-outline text-center">
            Manage Courses
          </a>
          <a href="/profile" className="btn-outline text-center">
            Update Profile
          </a>
        </div>
      </div>

      {/* Profile Status */}
      {dashboardData.profile && !dashboardData.profile.is_approved && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800">
                Account Pending Approval
              </h3>
              <div className="mt-2 text-sm text-yellow-700">
                Your tutor account is pending approval from an administrator. You can create courses, but they won't be visible to students until your account is approved.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard