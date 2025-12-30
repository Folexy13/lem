import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { courseApi } from '@/services/api'
import { PlusIcon } from '@heroicons/react/24/outline'

const Courses = () => {
  const { data: courses, isLoading } = useQuery({
    queryKey: ['courses'],
    queryFn: courseApi.getAll,
  })

  if (isLoading) {
    return <div className="text-center py-8">Loading courses...</div>
  }

  const courseList = courses?.data || []

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Courses</h1>
        <Link to="/courses/create" className="btn-primary flex items-center">
          <PlusIcon className="h-5 w-5 mr-2" />
          Create Course
        </Link>
      </div>

      {courseList.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-500 mb-4">You haven't created any courses yet.</p>
          <Link to="/courses/create" className="btn-primary inline-block">
            Create Your First Course
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courseList.map((course: any) => (
            <div key={course.id} className="card">
              <h3 className="text-lg font-semibold mb-2">{course.title}</h3>
              <p className="text-gray-600 text-sm mb-4">{course.description}</p>
              <div className="flex justify-between items-center">
                <span className={`px-2 py-1 text-xs rounded ${
                  course.status === 'published' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {course.status}
                </span>
                <Link to={`/courses/${course.id}`} className="text-primary-600 hover:text-primary-700">
                  Manage →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Courses