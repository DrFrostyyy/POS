import { createContext, useContext, useState, useEffect } from 'react'
import api from '../api/axios'

const SettingsContext = createContext()

export function useSettings() {
  return useContext(SettingsContext)
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({
    store_name: 'Tech Store',
    primary_color: '#FF6600',
    secondary_color: '#000000',
    tax_rate: 0,
    currency: 'PHP',
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Only load settings if user is authenticated
    const token = localStorage.getItem('access_token')
    if (token) {
      loadSettings()
    } else {
      setLoading(false)
    }
  }, [])

  const loadSettings = async () => {
    try {
      const response = await api.get('/settings/')
      const storeSettings = Array.isArray(response.data) ? response.data[0] : response.data
      if (storeSettings) {
        setSettings(storeSettings)
        // Update CSS variables
        document.documentElement.style.setProperty('--primary-color', storeSettings.primary_color)
        document.documentElement.style.setProperty('--secondary-color', storeSettings.secondary_color)
      }
    } catch (error) {
      // Silently fail if not authenticated - don't cause redirect loops
      if (error.response?.status !== 401) {
        console.error('Failed to load settings:', error)
      }
    } finally {
      setLoading(false)
    }
  }

  const updateSettings = async (newSettings) => {
    try {
      const settingsId = settings.id || (Array.isArray(settings) && settings[0]?.id)
      if (!settingsId) {
        // Create settings if they don't exist
        const response = await api.post('/settings/', newSettings)
        setSettings(response.data)
        document.documentElement.style.setProperty('--primary-color', response.data.primary_color)
        document.documentElement.style.setProperty('--secondary-color', response.data.secondary_color)
        return { success: true }
      }
      const response = await api.patch(`/settings/${settingsId}/`, newSettings)
      const updatedSettings = response.data
      setSettings(updatedSettings)
      // Update CSS variables
      document.documentElement.style.setProperty('--primary-color', updatedSettings.primary_color)
      document.documentElement.style.setProperty('--secondary-color', updatedSettings.secondary_color)
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error.response?.data || 'Failed to update settings',
      }
    }
  }

  // Expose a method to reload settings (useful after login)
  const reloadSettings = () => {
    const token = localStorage.getItem('access_token')
    if (token) {
      setLoading(true)
      loadSettings()
    }
  }

  return (
    <SettingsContext.Provider value={{ settings, loading, updateSettings, loadSettings, reloadSettings }}>
      {children}
    </SettingsContext.Provider>
  )
}

