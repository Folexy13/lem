import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { tutorApi } from '@/services/api'

interface Module {
  id?: string
  title: string
  description: string
  order: number
  sections: Section[]
}

interface Section {
  id?: string
  title: string
  order: number
  lessons: Lesson[]
}

interface Lesson {
  id?: string
  title: string
  type: 'video' | 'text' | 'document'
  content?: string
  video_url?: string
  document_url?: string
  duration?: number
  order: number
  is_free: boolean
}

const ModuleManager = () => {
  const { id: courseId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [modules, setModules] = useState<Module[]>([])
  const [selectedModule, setSelectedModule] = useState<Module | null>(null)
  const [selectedSection, setSelectedSection] = useState<Section | null>(null)
  const [isAddingModule, setIsAddingModule] = useState(false)
  const [isAddingSection, setIsAddingSection] = useState(false)
  const [isAddingLesson, setIsAddingLesson] = useState(false)
  const [editingItem, setEditingItem] = useState<any>(null)

  // Fetch course with modules
  const { data: course, isLoading } = useQuery({
    queryKey: ['course-modules', courseId],
    queryFn: async () => {
      const response = await tutorApi.getCourseById(courseId!)
      return response.data
    },
    enabled: !!courseId,
  })

  useEffect(() => {
    if (course?.modules) {
      setModules(course.modules)
    }
  }, [course])

  // Save modules mutation
  const saveModulesMutation = useMutation({
    mutationFn: (data: any) => tutorApi.updateCourseModules(courseId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-modules', courseId] })
    },
  })

  const handleAddModule = () => {
    const newModule: Module = {
      title: 'New Module',
      description: '',
      order: modules.length + 1,
      sections: []
    }
    setModules([...modules, newModule])
    setIsAddingModule(true)
    setSelectedModule(newModule)
  }

  const handleAddSection = (moduleIndex: number) => {
    const updatedModules = [...modules]
    const newSection: Section = {
      title: 'New Section',
      order: updatedModules[moduleIndex].sections.length + 1,
      lessons: []
    }
    updatedModules[moduleIndex].sections.push(newSection)
    setModules(updatedModules)
    setIsAddingSection(true)
    setSelectedSection(newSection)
  }

  const handleAddLesson = (moduleIndex: number, sectionIndex: number) => {
    const updatedModules = [...modules]
    const newLesson: Lesson = {
      title: 'New Lesson',
      type: 'video',
      order: updatedModules[moduleIndex].sections[sectionIndex].lessons.length + 1,
      is_free: false
    }
    updatedModules[moduleIndex].sections[sectionIndex].lessons.push(newLesson)
    setModules(updatedModules)
    setIsAddingLesson(true)
  }

  const handleDeleteModule = (moduleIndex: number) => {
    if (confirm('Are you sure you want to delete this module and all its content?')) {
      const updatedModules = modules.filter((_, index) => index !== moduleIndex)
      // Reorder remaining modules
      updatedModules.forEach((module, index) => {
        module.order = index + 1
      })
      setModules(updatedModules)
    }
  }

  const handleDeleteSection = (moduleIndex: number, sectionIndex: number) => {
    if (confirm('Are you sure you want to delete this section and all its lessons?')) {
      const updatedModules = [...modules]
      updatedModules[moduleIndex].sections = updatedModules[moduleIndex].sections.filter(
        (_, index) => index !== sectionIndex
      )
      // Reorder remaining sections
      updatedModules[moduleIndex].sections.forEach((section, index) => {
        section.order = index + 1
      })
      setModules(updatedModules)
    }
  }

  const handleDeleteLesson = (moduleIndex: number, sectionIndex: number, lessonIndex: number) => {
    if (confirm('Are you sure you want to delete this lesson?')) {
      const updatedModules = [...modules]
      updatedModules[moduleIndex].sections[sectionIndex].lessons = 
        updatedModules[moduleIndex].sections[sectionIndex].lessons.filter(
          (_, index) => index !== lessonIndex
        )
      // Reorder remaining lessons
      updatedModules[moduleIndex].sections[sectionIndex].lessons.forEach((lesson, index) => {
        lesson.order = index + 1
      })
      setModules(updatedModules)
    }
  }

  const handleSaveAll = () => {
    saveModulesMutation.mutate({ modules })
  }

  const moveModule = (fromIndex: number, direction: 'up' | 'down') => {
    const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1
    if (toIndex < 0 || toIndex >= modules.length) return

    const updatedModules = [...modules]
    const [movedModule] = updatedModules.splice(fromIndex, 1)
    updatedModules.splice(toIndex, 0, movedModule)
    
    // Update order numbers
    updatedModules.forEach((module, index) => {
      module.order = index + 1
    })
    
    setModules(updatedModules)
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Module Manager</h1>
            <p className="text-gray-600">{course?.title}</p>
          </div>
          <div className="flex space-x-4">
            <button
              onClick={() => navigate(`/tutor/courses/${courseId}/edit`)}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Edit Course Details
            </button>
            <button
              onClick={handleSaveAll}
              disabled={saveModulesMutation.isPending}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {saveModulesMutation.isPending ? 'Saving...' : 'Save All Changes'}
            </button>
          </div>
        </div>
      </div>

      {/* Course Structure */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Modules List */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Course Modules</h2>
              <button
                onClick={handleAddModule}
                className="inline-flex items-center px-3 py-1 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700"
              >
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add Module
              </button>
            </div>

            <div className="p-6">
              {modules.length === 0 ? (
                <div className="text-center py-8">
                  <svg className="w-12 h-12 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  <p className="text-gray-500 mb-4">No modules yet</p>
                  <button
                    onClick={handleAddModule}
                    className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                  >
                    Create First Module
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {modules.map((module, moduleIndex) => (
                    <div key={moduleIndex} className="border rounded-lg">
                      {/* Module Header */}
                      <div className="bg-gray-50 px-4 py-3 flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="flex flex-col">
                            <button
                              onClick={() => moveModule(moduleIndex, 'up')}
                              disabled={moduleIndex === 0}
                              className="text-gray-400 hover:text-gray-600 disabled:opacity-30"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                              </svg>
                            </button>
                            <button
                              onClick={() => moveModule(moduleIndex, 'down')}
                              disabled={moduleIndex === modules.length - 1}
                              className="text-gray-400 hover:text-gray-600 disabled:opacity-30"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>
                          </div>
                          <div>
                            <input
                              type="text"
                              value={module.title}
                              onChange={(e) => {
                                const updatedModules = [...modules]
                                updatedModules[moduleIndex].title = e.target.value
                                setModules(updatedModules)
                              }}
                              className="font-medium text-gray-900 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-primary-500 focus:outline-none"
                            />
                            <p className="text-sm text-gray-500">
                              {module.sections.length} sections, {
                                module.sections.reduce((acc, section) => acc + section.lessons.length, 0)
                              } lessons
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleAddSection(moduleIndex)}
                            className="text-primary-600 hover:text-primary-700"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDeleteModule(moduleIndex)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      {/* Module Content */}
                      <div className="p-4">
                        <textarea
                          value={module.description}
                          onChange={(e) => {
                            const updatedModules = [...modules]
                            updatedModules[moduleIndex].description = e.target.value
                            setModules(updatedModules)
                          }}
                          placeholder="Module description..."
                          rows={2}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />

                        {/* Sections */}
                        {module.sections.length > 0 && (
                          <div className="mt-4 space-y-3">
                            {module.sections.map((section, sectionIndex) => (
                              <div key={sectionIndex} className="border-l-2 border-gray-200 pl-4">
                                <div className="flex items-center justify-between mb-2">
                                  <input
                                    type="text"
                                    value={section.title}
                                    onChange={(e) => {
                                      const updatedModules = [...modules]
                                      updatedModules[moduleIndex].sections[sectionIndex].title = e.target.value
                                      setModules(updatedModules)
                                    }}
                                    className="font-medium text-gray-800 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-primary-500 focus:outline-none"
                                  />
                                  <div className="flex items-center space-x-2">
                                    <button
                                      onClick={() => handleAddLesson(moduleIndex, sectionIndex)}
                                      className="text-primary-600 hover:text-primary-700 text-sm"
                                    >
                                      Add Lesson
                                    </button>
                                    <button
                                      onClick={() => handleDeleteSection(moduleIndex, sectionIndex)}
                                      className="text-red-600 hover:text-red-700"
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                      </svg>
                                    </button>
                                  </div>
                                </div>

                                {/* Lessons */}
                                {section.lessons.length > 0 && (
                                  <div className="space-y-2 mt-2">
                                    {section.lessons.map((lesson, lessonIndex) => (
                                      <div key={lessonIndex} className="flex items-center justify-between bg-gray-50 rounded px-3 py-2">
                                        <div className="flex items-center space-x-3">
                                          <div className="w-8 h-8 bg-white rounded flex items-center justify-center">
                                            {lesson.type === 'video' && (
                                              <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                              </svg>
                                            )}
                                            {lesson.type === 'text' && (
                                              <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                              </svg>
                                            )}
                                            {lesson.type === 'document' && (
                                              <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                              </svg>
                                            )}
                                          </div>
                                          <div>
                                            <input
                                              type="text"
                                              value={lesson.title}
                                              onChange={(e) => {
                                                const updatedModules = [...modules]
                                                updatedModules[moduleIndex].sections[sectionIndex].lessons[lessonIndex].title = e.target.value
                                                setModules(updatedModules)
                                              }}
                                              className="text-sm text-gray-900 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-primary-500 focus:outline-none"
                                            />
                                            <div className="flex items-center space-x-2 mt-1">
                                              <select
                                                value={lesson.type}
                                                onChange={(e) => {
                                                  const updatedModules = [...modules]
                                                  updatedModules[moduleIndex].sections[sectionIndex].lessons[lessonIndex].type = e.target.value as 'video' | 'text' | 'document'
                                                  setModules(updatedModules)
                                                }}
                                                className="text-xs text-gray-600 bg-transparent border-0 focus:ring-0"
                                              >
                                                <option value="video">Video</option>
                                                <option value="text">Text</option>
                                                <option value="document">Document</option>
                                              </select>
                                              <label className="flex items-center text-xs">
                                                <input
                                                  type="checkbox"
                                                  checked={lesson.is_free}
                                                  onChange={(e) => {
                                                    const updatedModules = [...modules]
                                                    updatedModules[moduleIndex].sections[sectionIndex].lessons[lessonIndex].is_free = e.target.checked
                                                    setModules(updatedModules)
                                                  }}
                                                  className="w-3 h-3 text-primary-600 border-gray-300 rounded focus:ring-primary-500 mr-1"
                                                />
                                                Free
                                              </label>
                                            </div>
                                          </div>
                                        </div>
                                        <button
                                          onClick={() => handleDeleteLesson(moduleIndex, sectionIndex, lessonIndex)}
                                          className="text-red-600 hover:text-red-700"
                                        >
                                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                          </svg>
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Course Stats */}
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Statistics</h3>
            <dl className="space-y-3">
              <div className="flex justify-between">
                <dt className="text-sm text-gray-600">Total Modules</dt>
                <dd className="text-sm font-medium text-gray-900">{modules.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sm text-gray-600">Total Sections</dt>
                <dd className="text-sm font-medium text-gray-900">
                  {modules.reduce((acc, module) => acc + module.sections.length, 0)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sm text-gray-600">Total Lessons</dt>
                <dd className="text-sm font-medium text-gray-900">
                  {modules.reduce((acc, module) => 
                    acc + module.sections.reduce((sAcc, section) => sAcc + section.lessons.length, 0), 0
                  )}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sm text-gray-600">Free Lessons</dt>
                <dd className="text-sm font-medium text-gray-900">
                  {modules.reduce((acc, module) => 
                    acc + module.sections.reduce((sAcc, section) => 
                      sAcc + section.lessons.filter(lesson => lesson.is_free).length, 0
                    ), 0
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-blue-900 mb-2">Tips</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Organize content into logical modules</li>
              <li>• Use sections to group related lessons</li>
              <li>• Mark introductory lessons as free</li>
              <li>• Add clear descriptions for each module</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ModuleManager