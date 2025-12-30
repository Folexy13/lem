import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response
  },
  async (error) => {
    const originalRequest = error.config
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      
      try {
        const authStore = (await import('@/stores/authStore')).useAuthStore.getState()
        await authStore.refreshAccessToken()
        return api(originalRequest)
      } catch (refreshError) {
        window.location.href = '/login'
        return Promise.reject(refreshError)
      }
    }
    
    return Promise.reject(error)
  }
)

export default api

// Admin API endpoints
export const adminApi = {
  // Dashboard
  getDashboard: () => api.get('/admin/dashboard'),
  
  // Users
  getUsers: (params?: any) => api.get('/admin/users', { params }),
  getUserDetails: (id: string) => api.get(`/admin/users/${id}`),
  updateUserStatus: (id: string, data: any) => api.put(`/admin/users/${id}/status`, data),
  deleteUser: (id: string) => api.delete(`/admin/users/${id}`),
  
  // Tutors
  getPendingTutors: () => api.get('/admin/tutors/pending'),
  approveTutor: (id: string) => api.post(`/admin/tutors/${id}/approve`),
  rejectTutor: (id: string, reason: string) => api.post(`/admin/tutors/${id}/reject`, { reason }),
  
  // Courses
  getAllCourses: (params?: any) => api.get('/admin/courses', { params }),
  updateCourseStatus: (id: string, data: any) => api.put(`/admin/courses/${id}/status`, data),
  deleteCourse: (id: string, reason: string) => api.delete(`/admin/courses/${id}`, { data: { reason } }),
  
  // Advertisements
  getAdvertisements: (params?: any) => api.get('/admin/advertisements', { params }),
  createAdvertisement: (data: any) => api.post('/admin/advertisements', data),
  updateAdvertisement: (id: string, data: any) => api.put(`/admin/advertisements/${id}`, data),
  deleteAdvertisement: (id: string) => api.delete(`/admin/advertisements/${id}`),
  
  // Announcements
  getAnnouncements: (params?: any) => api.get('/admin/announcements', { params }),
  createAnnouncement: (data: any) => api.post('/admin/announcements', data),
  updateAnnouncement: (id: string, data: any) => api.put(`/admin/announcements/${id}`, data),
  deleteAnnouncement: (id: string) => api.delete(`/admin/announcements/${id}`),
  
  // Analytics
  getPlatformAnalytics: () => api.get('/admin/analytics/overview'),
  getRevenueAnalytics: () => api.get('/admin/analytics/revenue'),
  
  // Audit Logs
  getAuditLogs: (params?: any) => api.get('/admin/audit-logs', { params }),
}