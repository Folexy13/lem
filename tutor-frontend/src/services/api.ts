import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to handle token refresh
api.interceptors.request.use(
  (config) => {
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    return response
  },
  async (error) => {
    const originalRequest = error.config
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      
      try {
        // Try to refresh the token
        const authStore = (await import('@/stores/authStore')).useAuthStore.getState()
        await authStore.refreshAccessToken()
        
        // Retry the original request
        return api(originalRequest)
      } catch (refreshError) {
        // Refresh failed, redirect to login
        window.location.href = '/login'
        return Promise.reject(refreshError)
      }
    }
    
    return Promise.reject(error)
  }
)

export default api

// Public API (no auth required)
export const publicApi = {
  getCourses: (params?: any) => api.get('/courses', { params }),
  getCourseDetails: (id: string) => api.get(`/courses/${id}`),
}

// Student API
export const studentApi = {
  getEnrolledCourses: () => api.get('/my-courses'),
  enrollCourse: (courseId: string) => api.post(`/courses/${courseId}/enroll`),
  getCourseProgress: (courseId: string) => api.get(`/courses/${courseId}/progress`),
  updateLessonProgress: (lessonId: string, data: any) => api.post(`/lessons/${lessonId}/progress`, data),
  checkModuleUnlock: (moduleId: string) => api.get(`/modules/${moduleId}/check-unlock`),
}

// Tutor API
export const tutorApi = {
  getDashboard: () => api.get('/tutor/dashboard'),
  getCourses: () => api.get('/tutor/courses'),
  getCourseById: (id: string) => api.get(`/tutor/courses/${id}`),
  createCourse: (data: any) => api.post('/tutor/courses', data),
  updateCourse: (id: string, data: any) => api.put(`/tutor/courses/${id}`, data),
  updateCourseModules: (id: string, data: any) => api.put(`/tutor/courses/${id}/modules`, data),
  deleteCourse: (id: string) => api.delete(`/tutor/courses/${id}`),
  publishCourse: (id: string) => api.post(`/tutor/courses/${id}/publish`),
  getCourseAnalytics: (id: string) => api.get(`/tutor/courses/${id}/analytics`),
  getEarnings: () => api.get('/tutor/earnings'),
}

// Module API
export const moduleApi = {
  create: (courseId: string, data: any) => api.post(`/tutor/courses/${courseId}/modules`, data),
  update: (id: string, data: any) => api.put(`/tutor/modules/${id}`, data),
  delete: (id: string) => api.delete(`/tutor/modules/${id}`),
}

// Section API
export const sectionApi = {
  create: (moduleId: string, data: any) => api.post(`/tutor/modules/${moduleId}/sections`, data),
  update: (id: string, data: any) => api.put(`/tutor/sections/${id}`, data),
  delete: (id: string) => api.delete(`/tutor/sections/${id}`),
}

// Lesson API
export const lessonApi = {
  create: (sectionId: string, data: any) => api.post(`/tutor/sections/${sectionId}/lessons`, data),
  update: (id: string, data: any) => api.put(`/tutor/lessons/${id}`, data),
  delete: (id: string) => api.delete(`/tutor/lessons/${id}`),
}

// Profile API
export const profileApi = {
  get: () => api.get('/profile'),
  update: (data: any) => api.put('/profile', data),
}