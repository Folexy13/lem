import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { useLanguage } from '@/contexts/LanguageContext'
import { useTheme } from '@/contexts/ThemeContext'
import { useCurrency, currencies } from '@/contexts/CurrencyContext'
import { useState } from 'react'
import {
  MdDashboard,
  MdSearch,
  MdLibraryBooks,
  MdPerson,
  MdLogout,
  MdLanguage,
  MdAttachMoney,
  MdLightMode,
  MdDarkMode,
  MdPalette,
  MdExpandMore,
  MdCheck
} from 'react-icons/md'

const StudentLayout = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()
  const { language, setLanguage, t } = useLanguage()
  const { theme, toggleMode, setVariant } = useTheme()
  const { currency, setCurrency } = useCurrency()
  const [showLanguageMenu, setShowLanguageMenu] = useState(false)
  const [showCurrencyMenu, setShowCurrencyMenu] = useState(false)
  const [showThemeMenu, setShowThemeMenu] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navigation = [
    { name: t('nav.dashboard'), href: '/student/dashboard', icon: MdDashboard },
    { name: t('nav.courses'), href: '/student/browse', icon: MdSearch },
    { name: t('nav.myCourses'), href: '/student/my-courses', icon: MdLibraryBooks },
    { name: t('nav.profile'), href: '/student/profile', icon: MdPerson },
  ]

  const languages = [
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
  ]

  const themeVariants = [
    { value: 'default', name: 'Default', color: theme.mode === 'light' ? '#0ea5e9' : '#38bdf8' },
    { value: 'ocean', name: 'Ocean', color: theme.mode === 'light' ? '#06b6d4' : '#22d3ee' },
    { value: 'forest', name: 'Forest', color: theme.mode === 'light' ? '#10b981' : '#34d399' },
    { value: 'sunset', name: 'Sunset', color: theme.mode === 'light' ? '#f59e0b' : '#fbbf24' },
  ]

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-slate-900">
      {/* Top Navigation Bar */}
      <nav className="bg-white/80 backdrop-blur-lg border-b border-slate-200/60 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20">
            <div className="flex items-center gap-12">
              {/* Logo */}
              <div className="flex-shrink-0 flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white shadow-lg shadow-primary-500/30">
                  <span className="font-display font-bold text-xl">L</span>
                </div>
                <span className="text-xl font-display font-bold text-slate-900 tracking-tight">LEM Learning</span>
              </div>
              
              {/* Navigation Links */}
              <div className="hidden sm:flex sm:space-x-2">
                {navigation.map((item) => (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                      isActive(item.href)
                        ? 'bg-primary-50 text-primary-700 shadow-sm ring-1 ring-primary-200'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <item.icon className="mr-2.5 text-lg" />
                    {item.name}
                  </Link>
                ))}
              </div>
            </div>
            
            {/* Right Side - Settings & User */}
            <div className="flex items-center gap-3">
              {/* Settings Dropdown - Combines Theme, Currency, Language */}
              <div className="relative">
                <button
                  onClick={() => setShowThemeMenu(!showThemeMenu)}
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                  title="Settings"
                >
                  <MdPalette className="text-xl text-slate-600 dark:text-slate-300" />
                </button>
                
                {showThemeMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowThemeMenu(false)} />
                    <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-3 z-50">
                      {/* Header */}
                      <div className="px-4 pb-3 border-b border-slate-200 dark:border-slate-700">
                        <h3 className="font-semibold text-slate-900 dark:text-slate-100">Preferences</h3>
                      </div>

                      {/* Theme Mode */}
                      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2">Appearance</p>
                        <button
                          onClick={() => toggleMode()}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            {theme.mode === 'light' ? (
                              <MdLightMode className="text-xl text-amber-500" />
                            ) : (
                              <MdDarkMode className="text-xl text-indigo-400" />
                            )}
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {theme.mode === 'light' ? 'Light Mode' : 'Dark Mode'}
                            </span>
                          </div>
                          <span className="text-xs text-slate-500">Click to toggle</span>
                        </button>
                      </div>

                      {/* Theme Variants */}
                      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2">Color Theme</p>
                        <div className="grid grid-cols-2 gap-2">
                          {themeVariants.map((variant) => (
                            <button
                              key={variant.value}
                              onClick={() => setVariant(variant.value as any)}
                              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                                theme.variant === variant.value
                                  ? 'bg-slate-100 dark:bg-slate-700 ring-2 ring-primary-500'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-700'
                              }`}
                            >
                              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: variant.color }} />
                              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{variant.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Currency */}
                      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2">Currency</p>
                        <button
                          onClick={() => {
                            setShowThemeMenu(false)
                            setShowCurrencyMenu(true)
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-lg font-semibold">{currency.symbol}</span>
                            <div className="text-left">
                              <div className="text-sm font-medium text-slate-700 dark:text-slate-200">{currency.code}</div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">{currency.name}</div>
                            </div>
                          </div>
                          <MdExpandMore className="text-slate-400" />
                        </button>
                      </div>

                      {/* Language */}
                      <div className="px-4 py-3">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2">Language</p>
                        <div className="space-y-1">
                          {languages.map((lang) => (
                            <button
                              key={lang.code}
                              onClick={() => setLanguage(lang.code as any)}
                              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                                language === lang.code
                                  ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              <span className="text-xl">{lang.flag}</span>
                              <span className="font-medium flex-1 text-left">{lang.name}</span>
                              {language === lang.code && <MdCheck className="text-primary-600" />}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Currency Menu (Separate) */}
              {showCurrencyMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowCurrencyMenu(false)} />
                  <div className="fixed right-4 top-20 w-72 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-2 z-50 max-h-96 overflow-y-auto">
                    <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-700">
                      <h3 className="font-semibold text-slate-900 dark:text-slate-100">Select Currency</h3>
                    </div>
                    {currencies.map((curr) => (
                      <button
                        key={curr.code}
                        onClick={() => {
                          setCurrency(curr)
                          setShowCurrencyMenu(false)
                        }}
                        className={`w-full flex items-center justify-between px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${
                          currency.code === curr.code ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400' : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-lg font-semibold w-8">{curr.symbol}</span>
                          <div className="text-left">
                            <div className="font-medium">{curr.code}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">{curr.name}</div>
                          </div>
                        </div>
                        {currency.code === curr.code && <MdCheck className="text-primary-600" />}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="hidden md:flex items-center gap-3 pl-4 border-l border-slate-200 dark:border-slate-700">
                <div className="text-right">
                  <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                    {user?.first_name} {user?.last_name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full inline-block mt-0.5">
                    Student
                  </div>
                </div>
                <div className="h-10 w-10 rounded-full bg-slate-900 dark:bg-slate-700 text-white flex items-center justify-center font-semibold shadow-md ring-4 ring-slate-50 dark:ring-slate-800">
                  {user?.first_name?.[0]}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="text-slate-400 hover:text-red-500 transition-colors p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                title={t('nav.logout')}
              >
                <MdLogout className="text-xl" />
              </button>
            </div>
          </div>
        </div>
        
        {/* Mobile menu */}
        <div className="sm:hidden border-t border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800">
          <div className="grid grid-cols-4 gap-1 p-2">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`flex flex-col items-center justify-center py-3 rounded-xl transition-colors ${
                  isActive(item.href)
                    ? 'bg-primary-50 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <item.icon className="text-2xl mb-1" />
                <span className="text-[10px] font-medium">{item.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="animate-fade-in">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

export default StudentLayout