import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'

// Layouts
import StudentLayout from '@/components/StudentLayout'
import TutorLayout from '@/components/TutorLayout'

// Public pages
import Login from '@/pages/Login'
import Register from '@/pages/Register'

// Student pages
import StudentDashboard from '@/pages/student/Dashboard'
import BrowseCourses from '@/pages/student/BrowseCourses'
import CourseView from '@/pages/student/CourseView'
import LessonPlayer from '@/pages/student/LessonPlayer'
import MyCourses from '@/pages/student/MyCourses'
import StudentProfile from '@/pages/student/Profile'

// Tutor pages
import TutorDashboard from '@/pages/tutor/Dashboard'
import TutorCourses from '@/pages/tutor/Courses'
import CreateCourse from '@/pages/tutor/CreateCourse'
import EditCourse from '@/pages/tutor/EditCourse'
import ModuleManager from '@/pages/tutor/ModuleManager'
import Earnings from '@/pages/tutor/Earnings'
import TutorProfile from '@/pages/tutor/Profile'

function App() {
  const { isAuthenticated, user } = useAuthStore()
  const role = user?.role

  // Redirect based on role after login
  const getDefaultRoute = () => {
    if (!isAuthenticated) return '/login'
    if (role === 'student') return '/student/dashboard'
    if (role === 'tutor') return '/tutor/dashboard'
    return '/login'
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to={getDefaultRoute()} />} />
      <Route path="/register" element={!isAuthenticated ? <Register /> : <Navigate to={getDefaultRoute()} />} />
      <Route path="/" element={<Navigate to={getDefaultRoute()} />} />
      
      {/* Student routes */}
      <Route path="/student" element={
        isAuthenticated && role === 'student' ? <StudentLayout /> : <Navigate to="/login" />
      }>
        <Route index element={<Navigate to="/student/dashboard" />} />
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="browse" element={<BrowseCourses />} />
        <Route path="my-courses" element={<MyCourses />} />
        <Route path="course/:courseId" element={<CourseView />} />
        <Route path="course/:courseId/lesson/:lessonId" element={<LessonPlayer />} />
        <Route path="profile" element={<StudentProfile />} />
      </Route>
      
      {/* Tutor routes */}
      <Route path="/tutor" element={
        isAuthenticated && role === 'tutor' ? <TutorLayout /> : <Navigate to="/login" />
      }>
        <Route index element={<Navigate to="/tutor/dashboard" />} />
        <Route path="dashboard" element={<TutorDashboard />} />
        <Route path="courses" element={<TutorCourses />} />
        <Route path="courses/create" element={<CreateCourse />} />
        <Route path="courses/:id/edit" element={<EditCourse />} />
        <Route path="courses/:id/modules" element={<ModuleManager />} />
        <Route path="earnings" element={<Earnings />} />
        <Route path="profile" element={<TutorProfile />} />
      </Route>
    </Routes>
  )
}

export default App