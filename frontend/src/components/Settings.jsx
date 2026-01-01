import { useState, useEffect } from 'react'
import { useSettings } from '../context/SettingsContext'
import './Settings.css'

function Settings() {
  const { settings, updateSettings } = useSettings()
  const [formData, setFormData] = useState({
    store_name: '',
    primary_color: '#FF6600',
    secondary_color: '#000000',
    address: '',
    phone: '',
    email: '',
    tax_rate: 0,
    currency: 'PHP',
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (settings) {
      setFormData({
        store_name: settings.store_name || '',
        primary_color: settings.primary_color || '#FF6600',
        secondary_color: settings.secondary_color || '#000000',
        address: settings.address || '',
        phone: settings.phone || '',
        email: settings.email || '',
        tax_rate: settings.tax_rate || 0,
        currency: settings.currency || 'PHP',
      })
    }
  }, [settings])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')

    const result = await updateSettings(formData)
    setSaving(false)

    if (result.success) {
      setMessage('Settings saved successfully!')
      setTimeout(() => setMessage(''), 3000)
    } else {
      setMessage('Failed to save settings: ' + (result.error?.detail || 'Unknown error'))
    }
  }

  return (
    <div className="settings-page">
      <div className="page-header">
        <h1 className="page-title">Store Settings</h1>
      </div>

      {message && (
        <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="settings-form">
        <div className="settings-section">
          <h2>Store Information</h2>
          <div className="form-group">
            <label>Store Name *</label>
            <input
              type="text"
              value={formData.store_name}
              onChange={(e) => setFormData({ ...formData, store_name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Address</label>
            <textarea
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Phone</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="settings-section">
          <h2>Branding & Colors</h2>
          <div className="form-row">
            <div className="form-group">
              <label>Primary Color (Orange)</label>
              <div className="color-input-group">
                <input
                  type="color"
                  value={formData.primary_color}
                  onChange={(e) => setFormData({ ...formData, primary_color: e.target.value })}
                />
                <input
                  type="text"
                  value={formData.primary_color}
                  onChange={(e) => setFormData({ ...formData, primary_color: e.target.value })}
                  placeholder="#FF6600"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Secondary Color (Black)</label>
              <div className="color-input-group">
                <input
                  type="color"
                  value={formData.secondary_color}
                  onChange={(e) => setFormData({ ...formData, secondary_color: e.target.value })}
                />
                <input
                  type="text"
                  value={formData.secondary_color}
                  onChange={(e) => setFormData({ ...formData, secondary_color: e.target.value })}
                  placeholder="#000000"
                />
              </div>
            </div>
          </div>
          <div className="color-preview">
            <div
              className="preview-box"
              style={{
                background: formData.primary_color,
                color: formData.secondary_color,
              }}
            >
              Preview: {formData.store_name}
            </div>
          </div>
        </div>

        <div className="settings-section">
          <h2>Currency & Tax Settings</h2>
          <div className="form-row">
            <div className="form-group">
              <label>Currency</label>
              <select
                value={formData.currency}
                onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
              >
                <option value="PHP">Philippine Peso (₱)</option>
                <option value="USD">US Dollar ($)</option>
                <option value="EUR">Euro (€)</option>
                <option value="GBP">British Pound (£)</option>
                <option value="JPY">Japanese Yen (¥)</option>
                <option value="AUD">Australian Dollar (A$)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Tax Rate (%)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={formData.tax_rate}
                onChange={(e) => setFormData({ ...formData, tax_rate: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default Settings

