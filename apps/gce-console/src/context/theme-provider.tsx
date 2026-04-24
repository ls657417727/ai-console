import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getCookie, removeCookie, setCookie } from '@gce/sso-utils/cookies'

type Theme = 'dark' | 'light' | 'system' | 'custom'
type ResolvedTheme = Exclude<Theme, 'system'>

interface CustomColors {
  primary: string
  secondary: string
  accent: string
}

const DEFAULT_THEME = 'system'
const THEME_COOKIE_NAME = 'vite-ui-theme'
const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365 // 1 year

const CUSTOM_COLORS_STORAGE_KEY = 'gce-custom-colors'
const DEFAULT_CUSTOM_COLORS: CustomColors = {
  primary: '#316df2',
  secondary: '#316df2',
  accent: '#fa8f25',
}

type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
}

type ThemeProviderState = {
  defaultTheme: Theme
  resolvedTheme: ResolvedTheme
  theme: Theme
  customColors: CustomColors
  setTheme: (theme: Theme) => void
  setCustomColors: (colors: Partial<CustomColors>) => void
  resetTheme: () => void
  resetCustomColors: () => void
}

const initialState: ThemeProviderState = {
  defaultTheme: DEFAULT_THEME,
  resolvedTheme: 'light',
  theme: DEFAULT_THEME,
  customColors: DEFAULT_CUSTOM_COLORS,
  setTheme: () => null,
  setCustomColors: () => null,
  resetTheme: () => null,
  resetCustomColors: () => null,
}

const ThemeContext = createContext<ThemeProviderState>(initialState)

function getStoredCustomColors(): CustomColors {
  if (typeof window === 'undefined') return DEFAULT_CUSTOM_COLORS
  try {
    const stored = localStorage.getItem(CUSTOM_COLORS_STORAGE_KEY)
    if (stored) {
      return JSON.parse(stored)
    }
  } catch {
    // ignore
  }
  return DEFAULT_CUSTOM_COLORS
}

function setStoredCustomColors(colors: CustomColors): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(CUSTOM_COLORS_STORAGE_KEY, JSON.stringify(colors))
}

function applyCustomColors(colors: CustomColors): void {
  if (typeof window === 'undefined') return
  const root = window.document.documentElement

  root.style.setProperty('--primary', colors.primary)
  root.style.setProperty('--secondary', colors.secondary)
  root.style.setProperty('--warning', colors.accent)

  root.style.setProperty('--ring', colors.primary)
  root.style.setProperty('--accent-foreground', colors.primary)
  root.style.setProperty('--sidebar-primary', colors.primary)
  root.style.setProperty('--sidebar-accent-foreground', colors.primary)
  root.style.setProperty('--sidebar-ring', colors.primary)
  root.style.setProperty('--chart-1', colors.primary)
}

function clearCustomColors(): void {
  if (typeof window === 'undefined') return
  const root = window.document.documentElement

  root.style.removeProperty('--primary')
  root.style.removeProperty('--secondary')
  root.style.removeProperty('--warning')
  root.style.removeProperty('--ring')
  root.style.removeProperty('--accent-foreground')
  root.style.removeProperty('--sidebar-primary')
  root.style.removeProperty('--sidebar-accent-foreground')
  root.style.removeProperty('--sidebar-ring')
  root.style.removeProperty('--chart-1')
}

export function ThemeProvider({
  children,
  defaultTheme = DEFAULT_THEME,
  storageKey = THEME_COOKIE_NAME,
  ...props
}: ThemeProviderProps) {
  const [theme, _setTheme] = useState<Theme>(
    () => (getCookie(storageKey) as Theme) || defaultTheme
  )

  const [customColors, _setCustomColors] = useState<CustomColors>(
    () => getStoredCustomColors()
  )

  const resolvedTheme = useMemo((): ResolvedTheme => {
    if (theme === 'system' || theme === 'custom') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
    }
    return theme as ResolvedTheme
  }, [theme])

  useEffect(() => {
    const root = window.document.documentElement
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = (currentResolvedTheme: ResolvedTheme) => {
      root.classList.remove('light', 'dark')
      root.classList.add(currentResolvedTheme)
    }

    const handleChange = () => {
      if (theme === 'system' || theme === 'custom') {
        const systemTheme = mediaQuery.matches ? 'dark' : 'light'
        applyTheme(systemTheme)
      }
    }

    applyTheme(resolvedTheme)

    if (theme === 'custom') {
      applyCustomColors(customColors)
    } else {
      clearCustomColors()
    }

    mediaQuery.addEventListener('change', handleChange)

    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [theme, resolvedTheme, customColors])

  const setTheme = (theme: Theme) => {
    setCookie(storageKey, theme, THEME_COOKIE_MAX_AGE)
    _setTheme(theme)
  }

  const setCustomColors = (colors: Partial<CustomColors>) => {
    const newColors = { ...customColors, ...colors }
    _setCustomColors(newColors)
    setStoredCustomColors(newColors)
    if (theme === 'custom') {
      applyCustomColors(newColors)
    }
  }

  const resetTheme = () => {
    removeCookie(storageKey)
    _setTheme(DEFAULT_THEME)
  }

  const resetCustomColors = () => {
    _setCustomColors(DEFAULT_CUSTOM_COLORS)
    setStoredCustomColors(DEFAULT_CUSTOM_COLORS)
    if (theme === 'custom') {
      applyCustomColors(DEFAULT_CUSTOM_COLORS)
    }
  }

  const contextValue = {
    defaultTheme,
    resolvedTheme,
    theme,
    customColors,
    setTheme,
    setCustomColors,
    resetTheme,
    resetCustomColors,
  }

  return (
    <ThemeContext value={contextValue} {...props}>
      {children}
    </ThemeContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => {
  const context = useContext(ThemeContext)

  if (!context) throw new Error('useTheme must be used within a ThemeProvider')

  return context
}
