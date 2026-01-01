import { useEffect, useState } from 'react'
import { 
  MdPeople, 
  MdSchool, 
  MdLibraryBooks, 
  MdAttachMoney,
  MdTrendingUp,
  MdTrendingDown,
  MdCampaign
} from 'react-icons/md'
import api from '../services/api'

interface DashboardStats {
  total_users: number
  total_students: number
  total_tutors: number
  pending_tutors: number
  total_courses: number
  published_courses: number
  total_enrollments: number
  total_revenue: number
  active_ads: number
}

const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const response = await api.get('/admin/dashboard')
      setStats(response.data)
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      title: 'Total Users',
      value: stats?.total_users || 0,
      change: '+12%',
      trend: 'up',
      icon: MdPeople,
      gradient: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      iconColor: 'text-blue-500'
    },
    {
      title: 'Total Students',
      value: stats?.total_students || 0,
      change: '+8%',
      trend: 'up',
      icon: MdSchool,
      gradient: 'from-emerald-500 to-emerald-600',
      bgColor: 'bg-emerald-50',
      iconColor: 'text-emerald-500'
    },
    {
      title: 'Total Tutors',
      value: stats?.total_tutors || 0,
      change: '+5%',
      trend: 'up',
      icon: MdSchool,
      gradient: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50',
      iconColor: 'text-purple-500'
    },
    {
      title: 'Pending Approvals',
      value: stats?.pending_tutors || 0,
      change: '-2%',
      trend: 'down',
      icon: MdSchool,
      gradient: 'from-orange-500 to-orange-600',
      bgColor: 'bg-orange-50',
      iconColor: 'text-orange-500'
    },
    {
      title: 'Total Courses',
      value: stats?.total_courses || 0,
      change: '+15%',
      trend: 'up',
      icon: MdLibraryBooks,
      gradient: 'from-indigo-500 to-indigo-600',
      bgColor: 'bg-indigo-50',
      iconColor: 'text-indigo-500'
    },
    {
      title: 'Published Courses',
      value: stats?.published_courses || 0,
      change: '+10%',
      trend: 'up',
      icon: MdLibraryBooks,
      gradient: 'from-cyan-500 to-cyan-600',
      bgColor: 'bg-cyan-50',
      iconColor: 'text-cyan-500'
    },
    {
      title: 'Total Enrollments',
      value: stats?.total_enrollments || 0,
      change: '+20%',
      trend: 'up',
      icon: MdPeople,
      gradient: 'from-pink-500 to-pink-600',
      bgColor: 'bg-pink-50',
      iconColor: 'text-pink-500'
    },
    {
      title: 'Total Revenue',
      value: `$${(stats?.total_revenue || 0).toLocaleString()}`,
      change: '+25%',
      trend: 'up',
      icon: MdAttachMoney,
      gradient: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50',
      iconColor: 'text-green-500'
    },
    {
      title: 'Active Ads',
      value: stats?.active_ads || 0,
      change: '+3%',
      trend: 'up',
      icon: MdCampaign,
      gradient: 'from-rose-500 to-rose-600',
      bgColor: 'bg-rose-50',
      iconColor: 'text-rose-500'
    }
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner border-indigo-500"></div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="page-header">
        <h1 className="page-title">Dashboard Overview</h1>
        <p className="page-subtitle">Welcome back! Here's what's happening with your platform today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon
          const TrendIcon = stat.trend === 'up' ? MdTrendingUp : MdTrendingDown
          
          return (
            <div
              key={index}
              className="stat-card group"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="stat-label mb-2">{stat.title}</p>
                  <p className="stat-value mb-3">{stat.value}</p>
                  <div className="flex items-center gap-2">
                    <span className={`stat-change inline-flex items-center gap-1 px-2 py-1 rounded-md ${
                      stat.trend === 'up' 
                        ? 'bg-emerald-100 text-emerald-700' 
                        : 'bg-red-100 text-red-700'
                    }`}>
                      <TrendIcon className="text-sm" />
                      {stat.change}
                    </span>
                    <span className="text-xs text-slate-500">vs last month</span>
                  </div>
                </div>
                <div className={`stat-icon ${stat.bgColor} group-hover:scale-110 transition-transform`}>
                  <Icon className={`${stat.iconColor} text-2xl`} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Quick Actions */}
      <div className="section">
        <h2 className="section-title">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button className="btn-primary justify-start">
            <MdSchool className="text-xl" />
            Approve Tutors
          </button>
          <button className="btn-secondary justify-start">
            <MdLibraryBooks className="text-xl" />
            Review Courses
          </button>
          <button className="btn-secondary justify-start">
            <MdCampaign className="text-xl" />
            Create Ad
          </button>
          <button className="btn-secondary justify-start">
            <MdPeople className="text-xl" />
            Manage Users
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="section">
        <h2 className="section-title">Recent Activity</h2>
        <div className="card">
          <div className="divide-y divide-slate-200">
            {[
              { action: 'New tutor registration', user: 'John Doe', time: '5 minutes ago', type: 'info' },
              { action: 'Course published', user: 'Jane Smith', time: '1 hour ago', type: 'success' },
              { action: 'User reported content', user: 'Mike Johnson', time: '2 hours ago', type: 'warning' },
              { action: 'Payment received', user: 'Sarah Williams', time: '3 hours ago', type: 'success' },
            ].map((activity, index) => (
              <div key={index} className="p-4 hover:bg-slate-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      activity.type === 'success' ? 'bg-emerald-500' :
                      activity.type === 'warning' ? 'bg-orange-500' :
                      'bg-blue-500'
                    }`}></div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{activity.action}</p>
                      <p className="text-xs text-slate-600">{activity.user}</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">{activity.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard