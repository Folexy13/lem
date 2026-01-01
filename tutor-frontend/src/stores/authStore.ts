import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '@/services/api'

interface User {
  id: string
  email: string
  first_name: string
  last_name: string
  role: string
  tutor_status?: string  // 'pending' | 'approved' | 'suspended'
  tutor_profile?: {
    id: string
    bio: string
    expertise: string
    years_of_experience: number
    is_approved: boolean
    rating: number
    total_students: number
    total_earnings: number
  }
}

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  register: (data: RegisterData) => Promise<void>
  logout: () => void
  updateProfile: (data: any) => Promise<void>
  refreshAccessToken: () => Promise<void>
}

interface RegisterData {
  email: string
  password: string
  first_name: string
  last_name: string
  role?: string
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      login: async (email: string, password: string) => {
        try {
          const response = await api.post('/auth/login', { email, password })
          const { user, access_token, refresh_token } = response.data
          
          set({
            user,
            accessToken: access_token,
            refreshToken: refresh_token,
            isAuthenticated: true,
          })
          
          // Set default authorization header
          api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`
        } catch (error) {
          throw error
        }
      },

      register: async (data: RegisterData & { role?: string }) => {
        try {
          const response = await api.post('/auth/register', {
            ...data,
            role: data.role || 'student', // Default to student if not specified
          })
          const { user, access_token, refresh_token } = response.data
          
          set({
            user,
            accessToken: access_token,
            refreshToken: refresh_token,
            isAuthenticated: true,
          })
          
          api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`
        } catch (error) {
          throw error
        }
      },

      logout: () => {
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        })
        
        delete api.defaults.headers.common['Authorization']
      },

      updateProfile: async (data: any) => {
        try {
          await api.put('/profile', data)
          const response = await api.get('/profile')
          set({ user: response.data })
        } catch (error) {
          throw error
        }
      },

      refreshAccessToken: async () => {
        try {
          const { refreshToken } = get()
          if (!refreshToken) throw new Error('No refresh token')
          
          const response = await api.post('/auth/refresh', {
            refresh_token: refreshToken,
          })
          
          const { access_token, refresh_token } = response.data
          
          set({
            accessToken: access_token,
            refreshToken: refresh_token,
          })
          
          api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`
        } catch (error) {
          get().logout()
          throw error
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)

// Initialize auth header on app load
const state = useAuthStore.getState()
if (state.accessToken) {
  api.defaults.headers.common['Authorization'] = `Bearer ${state.accessToken}`
}