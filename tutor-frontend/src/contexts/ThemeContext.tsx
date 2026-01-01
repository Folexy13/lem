import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

export type ThemeMode = 'light' | 'dark'
export type ThemeVariant = 'default' | 'ocean' | 'forest' | 'sunset'

interface Theme {
  mode: ThemeMode
  variant: ThemeVariant
}

interface ThemeContextType {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleMode: () => void
  setVariant: (variant: ThemeVariant) => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

const themeColors = {
  light: {
    default: {
      primary: '#0ea5e9', // sky-500
      primaryHover: '#0284c7', // sky-600
      background: '#f8fafc', // slate-50
      surface: '#ffffff',
      text: '#0f172a', // slate-900
      textSecondary: '#64748b', // slate-500
    },
    ocean: {
      primary: '#06b6d4', // cyan-500
      primaryHover: '#0891b2', // cyan-600
      background: '#ecfeff', // cyan-50
      surface: '#ffffff',
      text: '#164e63', // cyan-900
      textSecondary: '#0e7490', // cyan-700
    },
    forest: {
      primary: '#10b981', // emerald-500
      primaryHover: '#059669', // emerald-600
      background: '#f0fdf4', // green-50
      surface: '#ffffff',
      text: '#064e3b', // emerald-900
      textSecondary: '#047857', // emerald-700
    },
    sunset: {
      primary: '#f59e0b', // amber-500
      primaryHover: '#d97706', // amber-600
      background: '#fffbeb', // amber-50
      surface: '#ffffff',
      text: '#78350f', // amber-900
      textSecondary: '#b45309', // amber-700
    },
  },
  dark: {
    default: {
      primary: '#38bdf8', // sky-400
      primaryHover: '#0ea5e9', // sky-500
      background: '#0f172a', // slate-900
      surface: '#1e293b', // slate-800
      text: '#f1f5f9', // slate-100
      textSecondary: '#94a3b8', // slate-400
    },
    ocean: {
      primary: '#22d3ee', // cyan-400
      primaryHover: '#06b6d4', // cyan-500
      background: '#164e63', // cyan-900
      surface: '#155e75', // cyan-800
      text: '#ecfeff', // cyan-50
      textSecondary: '#67e8f9', // cyan-300
    },
    forest: {
      primary: '#34d399', // emerald-400
      primaryHover: '#10b981', // emerald-500
      background: '#064e3b', // emerald-900
      surface: '#065f46', // emerald-800
      text: '#d1fae5', // emerald-100
      textSecondary: '#6ee7b7', // emerald-300
    },
    sunset: {
      primary: '#fbbf24', // amber-400
      primaryHover: '#f59e0b', // amber-500
      background: '#78350f', // amber-900
      surface: '#92400e', // amber-800
      text: '#fef3c7', // amber-100
      textSecondary: '#fcd34d', // amber-300
    },
  },
}

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem('theme')
      if (saved) {
        const parsed = JSON.parse(saved)
        // Validate the parsed data
        if (parsed && typeof parsed === 'object' && parsed.mode && parsed.variant) {
          return parsed as Theme
        }
      }
    } catch (error) {
      // If parsing fails, clear the invalid data
      localStorage.removeItem('theme')
    }
    return { mode: 'light' as ThemeMode, variant: 'default' as ThemeVariant }
  })

  useEffect(() => {
    localStorage.setItem('theme', JSON.stringify(theme))
    
    // Apply theme to document
    const root = document.documentElement
    const colors = themeColors[theme.mode][theme.variant]
    
    // Set CSS variables
    root.style.setProperty('--color-primary', colors.primary)
    root.style.setProperty('--color-primary-hover', colors.primaryHover)
    root.style.setProperty('--color-background', colors.background)
    root.style.setProperty('--color-surface', colors.surface)
    root.style.setProperty('--color-text', colors.text)
    root.style.setProperty('--color-text-secondary', colors.textSecondary)
    
    // Toggle dark class
    if (theme.mode === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [theme])

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme)
  }

  const toggleMode = () => {
    setThemeState(prev => ({
      ...prev,
      mode: prev.mode === 'light' ? 'dark' : 'light'
    }))
  }

  const setVariant = (variant: ThemeVariant) => {
    setThemeState(prev => ({
      ...prev,
      variant
    }))
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleMode, setVariant }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}