import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { tutorApi } from '@/services/api'
import { useAuthStore } from '@/stores/authStore'

const TutorDashboard = () => {
  const { user } = useAuthStore()

  // Fetch dashboard stats
  const { data: dashboardData, isLoading: statsLoading } = useQuery({
    queryKey: ['tutor-dashboard'],
    queryFn: async () => {
      const response = await tutorApi.getDashboard()
      return response.data
    },
  })

  // Extract data from dashboard response
  const stats = dashboardData?.stats
  const recentEnrollments = dashboardData?.recent_enrollments
  const coursePerformance = dashboardData?.course_performance

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const getStatusBadge = (status: string) => {
    const statusStyles = {
      approved: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      suspended: 'bg-red-100 text-red-800',
    }
    return statusStyles[status as keyof typeof statusStyles] || statusStyles.pending
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome back, {user?.email?.split('@')[0] || 'Instructor'}!
        </h1>
        <div className="flex items-center space-x-4">
          <p className="text-gray-600">Here's an overview of your teaching activity</p>
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(user?.tutor_status || 'pending')}`}>
            {user?.tutor_status?.toUpperCase() || 'PENDING'}
          </span>
        </div>
      </div>

      {/* Quick Actions */}
      {user?.tutor_status === 'approved' && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Link
            to="/tutor/courses/create"
            className="bg-primary-600 text-white rounded-lg p-4 hover:bg-primary-700 transition-colors"
          >
            <svg className="w-6 h-6 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <div className="font-semibold">Create New Course</div>
          </Link>
          
          <Link
            to="/tutor/courses"
            className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <svg className="w-6 h-6 mb-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <div className="font-semibold text-gray-900">Manage Courses</div>
          </Link>
          
          <Link
            to="/tutor/earnings"
            className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <svg className="w-6 h-6 mb-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="font-semibold text-gray-900">View Earnings</div>
          </Link>
          
          <Link
            to="/tutor/profile"
            className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <svg className="w-6 h-6 mb-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <div className="font-semibold text-gray-900">Edit Profile</div>
          </Link>
        </div>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <span className="text-sm text-gray-500">This Month</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats?.total_courses || 0}</div>
          <div className="text-sm text-gray-600">Total Courses</div>
          <div className="mt-2 text-xs text-green-600">
            {stats?.published_courses || 0} Published
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <span className="text-sm text-gray-500">All Time</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats?.total_students || 0}</div>
          <div className="text-sm text-gray-600">Total Students</div>
          <div className="mt-2 text-xs text-green-600">
            +{stats?.new_students_this_month || 0} this month
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-sm text-gray-500">Average</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats?.avg_completion_rate?.toFixed(1) || 0}%</div>
          <div className="text-sm text-gray-600">Completion Rate</div>
          <div className="mt-2 text-xs text-purple-600">
            {stats?.completed_lessons || 0} lessons completed
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-sm text-gray-500">This Month</span>
          </div>
          <div className="text-2xl font-bold text-gray-900">${stats?.total_earnings?.toFixed(2) || '0.00'}</div>
          <div className="text-sm text-gray-600">Total Earnings</div>
          <div className="mt-2 text-xs text-yellow-600">
            ${stats?.earnings_this_month?.toFixed(2) || '0.00'} this month
          </div>
        </div>
      </div>

      {/* Course Performance */}
      {coursePerformance && coursePerformance.length > 0 && (
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="px-6 py-4 border-b">
            <h2 className="text-lg font-semibold text-gray-900">Course Performance</h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {coursePerformance.slice(0, 5).map((course: any) => (
                <div key={course.id} className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{course.title}</h3>
                    <div className="flex items-center space-x-4 mt-1">
                      <span className="text-sm text-gray-500">
                        {course.enrolled_students} students
                      </span>
                      <span className="text-sm text-gray-500">
                        {course.avg_rating?.toFixed(1) || 'N/A'} ⭐
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-semibold text-gray-900">
                      ${course.revenue?.toFixed(2) || '0.00'}
                    </div>
                    <div className="text-sm text-gray-500">
                      {course.completion_rate?.toFixed(0) || 0}% completion
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {coursePerformance.length > 5 && (
              <Link
                to="/tutor/courses"
                className="mt-4 block text-center text-primary-600 hover:text-primary-700 font-medium"
              >
                View All Courses →
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Recent Enrollments */}
      {recentEnrollments && recentEnrollments.length > 0 && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b">
            <h2 className="text-lg font-semibold text-gray-900">Recent Enrollments</h2>
          </div>
          <div className="p-6">
            <div className="space-y-3">
              {recentEnrollments.slice(0, 10).map((enrollment: any) => (
                <div key={enrollment.id} className="flex items-center justify-between py-2">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-gray-600">
                        {enrollment.student_name?.charAt(0)?.toUpperCase() || 'S'}
                      </span>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900">{enrollment.student_name}</p>
                      <p className="text-xs text-gray-500">
                        Enrolled in {enrollment.course_title}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-900">
                      ${enrollment.amount?.toFixed(2) || 'Free'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(enrollment.enrolled_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Pending Approval Notice */}
      {user?.tutor_status === 'pending' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
          <svg className="w-12 h-12 text-yellow-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Account Pending Approval</h3>
          <p className="text-gray-600 mb-4">
            Your tutor account is currently under review. You'll be able to create and publish courses once approved.
          </p>
          <Link
            to="/tutor/profile"
            className="inline-flex items-center px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
          >
            Complete Your Profile
          </Link>
        </div>
      )}

      {/* Suspended Account Notice */}
      {user?.tutor_status === 'suspended' && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <svg className="w-12 h-12 text-red-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Account Suspended</h3>
          <p className="text-gray-600">
            Your tutor account has been suspended. Please contact support for more information.
          </p>
        </div>
      )}
    </div>
  )
}

export default TutorDashboard