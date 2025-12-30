import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { publicApi, studentApi } from '@/services/api'

const LessonPlayer = () => {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>()
  const navigate = useNavigate()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [currentModule, setCurrentModule] = useState<any>(null)
  const [currentSection, setCurrentSection] = useState<any>(null)
  const [currentLesson, setCurrentLesson] = useState<any>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [watchTime, setWatchTime] = useState(0)
  const [totalDuration, setTotalDuration] = useState(0)

  // Fetch course details with progress
  const { data: courseData } = useQuery({
    queryKey: ['course-with-progress', courseId],
    queryFn: async () => {
      const [courseRes, progressRes] = await Promise.all([
        publicApi.getCourseDetails(courseId!),
        studentApi.getCourseProgress(courseId!)
      ])
      return { course: courseRes.data, progress: progressRes.data }
    },
    enabled: !!courseId,
  })

  // Update lesson progress
  const progressMutation = useMutation({
    mutationFn: (data: any) => studentApi.updateLessonProgress(lessonId!, data),
  })

  // Find current lesson and its position
  useEffect(() => {
    if (courseData?.course && lessonId) {
      for (const module of courseData.course.modules || []) {
        for (const section of module.sections || []) {
          const lesson = section.lessons?.find((l: any) => l.id === lessonId)
          if (lesson) {
            setCurrentModule(module)
            setCurrentSection(section)
            setCurrentLesson(lesson)
            return
          }
        }
      }
    }
  }, [courseData, lessonId])

  // Track video progress
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleTimeUpdate = () => {
      setWatchTime(Math.floor(video.currentTime))
    }

    const handleLoadedMetadata = () => {
      setTotalDuration(Math.floor(video.duration))
    }

    const handleEnded = () => {
      // Update progress when video ends
      progressMutation.mutate({
        watched_seconds: totalDuration,
        total_seconds: totalDuration,
      })
    }

    video.addEventListener('timeupdate', handleTimeUpdate)
    video.addEventListener('loadedmetadata', handleLoadedMetadata)
    video.addEventListener('ended', handleEnded)

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate)
      video.removeEventListener('loadedmetadata', handleLoadedMetadata)
      video.removeEventListener('ended', handleEnded)
    }
  }, [totalDuration])

  // Save progress periodically
  useEffect(() => {
    if (watchTime > 0 && watchTime % 10 === 0) {
      progressMutation.mutate({
        watched_seconds: watchTime,
        total_seconds: totalDuration,
      })
    }
  }, [watchTime, totalDuration])

  const navigateToLesson = (newLessonId: string) => {
    navigate(`/student/course/${courseId}/lesson/${newLessonId}`)
  }

  const getNextLesson = () => {
    const modules = courseData?.course?.modules || []
    let foundCurrent = false
    
    for (const module of modules) {
      for (const section of module.sections || []) {
        for (const lesson of section.lessons || []) {
          if (foundCurrent) return lesson
          if (lesson.id === lessonId) foundCurrent = true
        }
      }
    }
    return null
  }

  const getPreviousLesson = () => {
    const modules = courseData?.course?.modules || []
    let previousLesson = null
    
    for (const module of modules) {
      for (const section of module.sections || []) {
        for (const lesson of section.lessons || []) {
          if (lesson.id === lessonId) return previousLesson
          previousLesson = lesson
        }
      }
    }
    return null
  }

  const isLessonCompleted = (lessonId: string) => {
    return courseData?.progress?.progress?.some(
      (p: any) => p.lesson_id === lessonId && p.is_completed
    )
  }

  const isModuleUnlocked = (module: any) => {
    // First module is always unlocked
    if (module.order === 1) return true
    
    // Check module progress
    const moduleProgress = courseData?.progress?.module_progress?.find(
      (mp: any) => mp.module_id === module.id
    )
    return moduleProgress?.is_unlocked || false
  }

  return (
    <div className="h-screen flex bg-gray-900">
      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col ${sidebarOpen ? 'mr-80' : ''}`}>
        {/* Top Bar */}
        <div className="bg-gray-800 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center">
            <button
              onClick={() => navigate(`/student/course/${courseId}`)}
              className="text-gray-400 hover:text-white mr-4"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 className="text-white font-semibold">{courseData?.course?.title}</h1>
              <p className="text-gray-400 text-sm">
                {currentModule?.title} • {currentSection?.title}
              </p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-gray-400 hover:text-white"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        {/* Video/Content Area */}
        <div className="flex-1 bg-black flex items-center justify-center">
          {currentLesson?.type === 'video' && currentLesson?.video_url && (
            <video
              ref={videoRef}
              src={currentLesson.video_url}
              controls
              className="w-full h-full"
              controlsList="nodownload"
            />
          )}
          
          {currentLesson?.type === 'text' && (
            <div className="w-full max-w-4xl mx-auto p-8 bg-white overflow-y-auto">
              <h2 className="text-2xl font-bold mb-4">{currentLesson.title}</h2>
              <div 
                className="prose max-w-none"
                dangerouslySetInnerHTML={{ __html: currentLesson.content }}
              />
            </div>
          )}
          
          {currentLesson?.type === 'document' && currentLesson?.document_url && (
            <div className="w-full h-full flex items-center justify-center">
              <div className="text-center">
                <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                <h3 className="text-white text-lg mb-4">{currentLesson.title}</h3>
                <a
                  href={currentLesson.document_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Download Document
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Navigation */}
        <div className="bg-gray-800 px-6 py-4 flex items-center justify-between">
          <button
            onClick={() => {
              const prev = getPreviousLesson()
              if (prev) navigateToLesson(prev.id)
            }}
            disabled={!getPreviousLesson()}
            className="flex items-center px-4 py-2 text-white bg-gray-700 rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Previous
          </button>
          
          <div className="text-white">
            {currentLesson?.title}
          </div>
          
          <button
            onClick={() => {
              const next = getNextLesson()
              if (next) navigateToLesson(next.id)
            }}
            disabled={!getNextLesson()}
            className="flex items-center px-4 py-2 text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
            <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Sidebar - Course Content */}
      {sidebarOpen && (
        <div className="w-80 bg-gray-800 border-l border-gray-700 overflow-y-auto">
          <div className="p-4 border-b border-gray-700">
            <h3 className="text-white font-semibold">Course Content</h3>
            <div className="mt-2 text-sm text-gray-400">
              {courseData?.progress?.enrollment?.progress_percent?.toFixed(0) || 0}% Complete
            </div>
            <div className="mt-2 w-full bg-gray-700 rounded-full h-2">
              <div 
                className="bg-primary-600 h-2 rounded-full transition-all"
                style={{ width: `${courseData?.progress?.enrollment?.progress_percent || 0}%` }}
              />
            </div>
          </div>
          
          <div className="p-4">
            {courseData?.course?.modules?.map((module: any, moduleIndex: number) => (
              <div key={module.id} className="mb-6">
                <div className="flex items-center mb-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 ${
                    isModuleUnlocked(module) ? 'bg-primary-600' : 'bg-gray-600'
                  }`}>
                    {isModuleUnlocked(module) ? (
                      <span className="text-white text-sm">{moduleIndex + 1}</span>
                    ) : (
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1">
                    <h4 className="text-white text-sm font-medium">{module.title}</h4>
                    {!isModuleUnlocked(module) && (
                      <p className="text-xs text-gray-500">Locked</p>
                    )}
                  </div>
                </div>
                
                {isModuleUnlocked(module) && module.sections?.map((section: any) => (
                  <div key={section.id} className="ml-11 mb-3">
                    <h5 className="text-gray-400 text-xs uppercase tracking-wider mb-2">
                      {section.title}
                    </h5>
                    {section.lessons?.map((lesson: any) => (
                      <button
                        key={lesson.id}
                        onClick={() => navigateToLesson(lesson.id)}
                        className={`w-full text-left flex items-center p-2 rounded hover:bg-gray-700 mb-1 ${
                          lesson.id === lessonId ? 'bg-gray-700' : ''
                        }`}
                      >
                        <div className="w-5 h-5 mr-3">
                          {isLessonCompleted(lesson.id) ? (
                            <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          ) : lesson.id === lessonId ? (
                            <svg className="w-5 h-5 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          ) : (
                            <div className="w-5 h-5 border-2 border-gray-600 rounded-full" />
                          )}
                        </div>
                        <div className="flex-1">
                          <p className={`text-sm ${
                            lesson.id === lessonId ? 'text-white' : 'text-gray-300'
                          }`}>
                            {lesson.title}
                          </p>
                          {lesson.duration && (
                            <p className="text-xs text-gray-500">{lesson.duration} min</p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default LessonPlayer