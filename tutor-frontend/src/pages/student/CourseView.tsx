import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { publicApi, studentApi } from '@/services/api'
import { useAuthStore } from '@/stores/authStore'

const CourseView = () => {
  const { courseId } = useParams<{ courseId: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const [expandedModules, setExpandedModules] = useState<string[]>([])

  // Fetch course details
  const { data: course, isLoading } = useQuery({
    queryKey: ['course', courseId],
    queryFn: () => publicApi.getCourseDetails(courseId!),
    enabled: !!courseId,
  })

  // Check if student is enrolled
  const { data: enrolledCourses } = useQuery({
    queryKey: ['enrolled-courses'],
    queryFn: studentApi.getEnrolledCourses,
    enabled: isAuthenticated,
  })

  const isEnrolled = enrolledCourses?.data?.some((e: any) => e.course_id === courseId)

  // Enroll mutation
  const enrollMutation = useMutation({
    mutationFn: () => studentApi.enrollCourse(courseId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enrolled-courses'] })
      navigate(`/student/course/${courseId}/lesson/start`)
    },
  })

  const handleEnroll = () => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    enrollMutation.mutate()
  }

  const toggleModule = (moduleId: string) => {
    setExpandedModules(prev =>
      prev.includes(moduleId)
        ? prev.filter(id => id !== moduleId)
        : [...prev, moduleId]
    )
  }

  const startLearning = () => {
    // Find first lesson
    const firstLesson = course?.data?.modules?.[0]?.sections?.[0]?.lessons?.[0]
    if (firstLesson) {
      navigate(`/student/course/${courseId}/lesson/${firstLesson.id}`)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading course details...</div>
      </div>
    )
  }

  const courseData = course?.data

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Course Header */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden mb-8">
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 px-8 py-12 text-white">
          <div className="max-w-4xl">
            <div className="flex items-center mb-4">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                courseData?.type === 'free' 
                  ? 'bg-green-100 text-green-800'
                  : courseData?.type === 'paid'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-purple-100 text-purple-800'
              }`}>
                {courseData?.type === 'free' ? 'Free Course' : courseData?.type === 'paid' ? 'Paid Course' : 'Hybrid Course'}
              </span>
              <span className="ml-3 text-white/80">
                {courseData?.language?.toUpperCase()}
              </span>
            </div>
            
            <h1 className="text-4xl font-bold mb-4">{courseData?.title}</h1>
            <p className="text-xl text-white/90 mb-6">{courseData?.description}</p>
            
            <div className="flex items-center space-x-6 text-white/80">
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                {courseData?.tutor?.user?.first_name} {courseData?.tutor?.user?.last_name}
              </div>
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {courseData?.duration || 0} minutes
              </div>
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {courseData?.modules?.length || 0} modules
              </div>
            </div>
          </div>
        </div>
        
        {/* Action Bar */}
        <div className="px-8 py-6 bg-gray-50 border-t">
          <div className="flex items-center justify-between">
            <div>
              {courseData?.type !== 'free' && (
                <div className="text-3xl font-bold text-gray-900">
                  ${courseData?.price}
                </div>
              )}
            </div>
            <div>
              {isEnrolled ? (
                <button
                  onClick={startLearning}
                  className="px-6 py-3 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Continue Learning
                </button>
              ) : (
                <button
                  onClick={handleEnroll}
                  disabled={enrollMutation.isPending}
                  className="px-6 py-3 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
                >
                  {enrollMutation.isPending ? 'Enrolling...' : courseData?.type === 'free' ? 'Enroll for Free' : 'Enroll Now'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Course Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2">
          {/* Course Curriculum */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Course Curriculum</h2>
            
            {courseData?.modules?.map((module: any, moduleIndex: number) => (
              <div key={module.id} className="mb-4">
                <button
                  onClick={() => toggleModule(module.id)}
                  className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center mr-3">
                      <span className="text-sm font-semibold text-primary-600">
                        {moduleIndex + 1}
                      </span>
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-gray-900">{module.title}</h3>
                      <p className="text-sm text-gray-600">
                        {module.sections?.length || 0} sections • 
                        {module.sections?.reduce((acc: number, section: any) => 
                          acc + (section.lessons?.length || 0), 0
                        )} lessons
                      </p>
                    </div>
                  </div>
                  <svg
                    className={`w-5 h-5 text-gray-400 transition-transform ${
                      expandedModules.includes(module.id) ? 'transform rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                
                {expandedModules.includes(module.id) && (
                  <div className="mt-2 ml-11">
                    {module.sections?.map((section: any, sectionIndex: number) => (
                      <div key={section.id} className="mb-3">
                        <h4 className="font-medium text-gray-800 mb-2">
                          Section {sectionIndex + 1}: {section.title}
                        </h4>
                        <div className="space-y-1">
                          {section.lessons?.map((lesson: any, lessonIndex: number) => (
                            <div
                              key={lesson.id}
                              className="flex items-center p-2 text-sm text-gray-600 hover:bg-gray-50 rounded"
                            >
                              <div className="w-6 h-6 mr-3">
                                {lesson.type === 'video' && (
                                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                )}
                                {lesson.type === 'text' && (
                                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                  </svg>
                                )}
                                {lesson.type === 'document' && (
                                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                  </svg>
                                )}
                              </div>
                              <span className="flex-1">
                                Lesson {lessonIndex + 1}: {lesson.title}
                              </span>
                              {lesson.duration && (
                                <span className="text-xs text-gray-500">
                                  {lesson.duration} min
                                </span>
                              )}
                              {lesson.is_free && !isEnrolled && (
                                <span className="ml-2 px-2 py-0.5 text-xs bg-green-100 text-green-800 rounded-full">
                                  Free Preview
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1">
          {/* Instructor Info */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Instructor</h3>
            <div className="flex items-center mb-4">
              <div className="w-16 h-16 bg-gray-300 rounded-full flex items-center justify-center">
                <span className="text-xl font-medium text-gray-600">
                  {courseData?.tutor?.user?.first_name?.[0]}{courseData?.tutor?.user?.last_name?.[0]}
                </span>
              </div>
              <div className="ml-4">
                <p className="font-medium text-gray-900">
                  {courseData?.tutor?.user?.first_name} {courseData?.tutor?.user?.last_name}
                </p>
                <p className="text-sm text-gray-600">
                  {courseData?.tutor?.expertise || 'Expert Instructor'}
                </p>
              </div>
            </div>
            {courseData?.tutor?.bio && (
              <p className="text-sm text-gray-600">
                {courseData.tutor.bio}
              </p>
            )}
            <div className="mt-4 pt-4 border-t">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Experience</span>
                <span className="font-medium">
                  {courseData?.tutor?.years_of_experience || 0} years
                </span>
              </div>
              <div className="flex items-center justify-between text-sm mt-2">
                <span className="text-gray-600">Total Students</span>
                <span className="font-medium">
                  {courseData?.tutor?.total_students || 0}
                </span>
              </div>
              {courseData?.tutor?.rating > 0 && (
                <div className="flex items-center justify-between text-sm mt-2">
                  <span className="text-gray-600">Rating</span>
                  <span className="font-medium">
                    ⭐ {courseData.tutor.rating.toFixed(1)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Course Features */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">This course includes</h3>
            <div className="space-y-3">
              <div className="flex items-center">
                <svg className="w-5 h-5 text-green-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm text-gray-600">
                  {courseData?.duration || 0} minutes of content
                </span>
              </div>
              <div className="flex items-center">
                <svg className="w-5 h-5 text-green-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm text-gray-600">
                  {courseData?.modules?.length || 0} structured modules
                </span>
              </div>
              <div className="flex items-center">
                <svg className="w-5 h-5 text-green-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm text-gray-600">
                  Certificate of completion
                </span>
              </div>
              <div className="flex items-center">
                <svg className="w-5 h-5 text-green-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm text-gray-600">
                  Lifetime access
                </span>
              </div>
              <div className="flex items-center">
                <svg className="w-5 h-5 text-green-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm text-gray-600">
                  Mobile and desktop access
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CourseView