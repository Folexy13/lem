import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { studentApi } from '@/services/api'

const MyCourses = () => {
  const [filter, setFilter] = useState<'all' | 'in-progress' | 'completed'>('all')
  
  const { data: enrollments, isLoading } = useQuery({
    queryKey: ['my-courses'],
    queryFn: async () => {
      const response = await studentApi.getEnrolledCourses()
      return response.data
    },
  })

  const filteredEnrollments = enrollments?.filter((enrollment: any) => {
    if (filter === 'all') return true
    if (filter === 'completed') return enrollment.progress_percent === 100
    if (filter === 'in-progress') return enrollment.progress_percent < 100
    return true
  })

  const getCourseStatus = (progressPercent: number) => {
    if (progressPercent === 0) return { text: 'Not Started', color: 'text-gray-500' }
    if (progressPercent === 100) return { text: 'Completed', color: 'text-green-600' }
    return { text: 'In Progress', color: 'text-blue-600' }
  }

  const getNextLesson = (enrollment: any) => {
    // This would ideally come from the backend
    return enrollment.last_accessed_lesson || null
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">My Courses</h1>
        <p className="text-gray-600">Continue learning from where you left off</p>
      </div>

      {/* Filters */}
      <div className="flex space-x-4 mb-6">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'all'
              ? 'bg-primary-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          All Courses ({enrollments?.length || 0})
        </button>
        <button
          onClick={() => setFilter('in-progress')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'in-progress'
              ? 'bg-primary-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          In Progress ({enrollments?.filter((e: any) => e.progress_percent > 0 && e.progress_percent < 100).length || 0})
        </button>
        <button
          onClick={() => setFilter('completed')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'completed'
              ? 'bg-primary-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Completed ({enrollments?.filter((e: any) => e.progress_percent === 100).length || 0})
        </button>
      </div>

      {/* Course Grid */}
      {filteredEnrollments && filteredEnrollments.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEnrollments.map((enrollment: any) => {
            const status = getCourseStatus(enrollment.progress_percent)
            const nextLesson = getNextLesson(enrollment)
            
            return (
              <div key={enrollment.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                {/* Course Thumbnail */}
                <div className="relative h-48 bg-gradient-to-br from-primary-500 to-primary-700">
                  {enrollment.course?.thumbnail_url ? (
                    <img
                      src={enrollment.course.thumbnail_url}
                      alt={enrollment.course.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <svg className="w-16 h-16 text-white/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                    </div>
                  )}
                  
                  {/* Status Badge */}
                  <div className="absolute top-4 right-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium bg-white ${status.color}`}>
                      {status.text}
                    </span>
                  </div>
                </div>

                {/* Course Info */}
                <div className="p-4">
                  <h3 className="font-semibold text-lg text-gray-900 mb-2 line-clamp-2">
                    {enrollment.course?.title}
                  </h3>
                  
                  <p className="text-sm text-gray-600 mb-4">
                    By {enrollment.course?.instructor?.name}
                  </p>

                  {/* Progress Bar */}
                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-1">
                      <span>Progress</span>
                      <span>{enrollment.progress_percent?.toFixed(0) || 0}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-primary-600 h-2 rounded-full transition-all"
                        style={{ width: `${enrollment.progress_percent || 0}%` }}
                      />
                    </div>
                  </div>

                  {/* Last Accessed */}
                  {enrollment.last_accessed_at && (
                    <p className="text-xs text-gray-500 mb-4">
                      Last accessed: {new Date(enrollment.last_accessed_at).toLocaleDateString()}
                    </p>
                  )}

                  {/* Action Buttons */}
                  <div className="flex space-x-2">
                    {enrollment.progress_percent === 100 ? (
                      <>
                        <Link
                          to={`/student/course/${enrollment.course_id}`}
                          className="flex-1 text-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                        >
                          Review Course
                        </Link>
                        <button className="px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </button>
                      </>
                    ) : nextLesson ? (
                      <Link
                        to={`/student/course/${enrollment.course_id}/lesson/${nextLesson.id}`}
                        className="flex-1 flex items-center justify-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                      >
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Continue Learning
                      </Link>
                    ) : (
                      <Link
                        to={`/student/course/${enrollment.course_id}`}
                        className="flex-1 text-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                      >
                        {enrollment.progress_percent > 0 ? 'Continue' : 'Start Course'}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-12">
          <svg className="w-24 h-24 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            {filter === 'completed' ? 'No completed courses yet' : 
             filter === 'in-progress' ? 'No courses in progress' : 
             'No courses enrolled yet'}
          </h3>
          <p className="text-gray-600 mb-6">
            {filter === 'all' && 'Start learning by browsing available courses'}
          </p>
          {filter === 'all' && (
            <Link
              to="/student/browse"
              className="inline-flex items-center px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Browse Courses
              <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          )}
        </div>
      )}

      {/* Learning Stats */}
      {enrollments && enrollments.length > 0 && (
        <div className="mt-12 bg-gray-50 rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Learning Stats</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg p-4">
              <div className="text-2xl font-bold text-primary-600">{enrollments.length}</div>
              <div className="text-sm text-gray-600">Total Courses</div>
            </div>
            <div className="bg-white rounded-lg p-4">
              <div className="text-2xl font-bold text-blue-600">
                {enrollments.filter((e: any) => e.progress_percent > 0 && e.progress_percent < 100).length}
              </div>
              <div className="text-sm text-gray-600">In Progress</div>
            </div>
            <div className="bg-white rounded-lg p-4">
              <div className="text-2xl font-bold text-green-600">
                {enrollments.filter((e: any) => e.progress_percent === 100).length}
              </div>
              <div className="text-sm text-gray-600">Completed</div>
            </div>
            <div className="bg-white rounded-lg p-4">
              <div className="text-2xl font-bold text-purple-600">
                {enrollments.reduce((acc: number, e: any) => acc + (e.total_lessons_completed || 0), 0)}
              </div>
              <div className="text-sm text-gray-600">Lessons Completed</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MyCourses