import { useState, useEffect } from 'react'
import api from '../api/axios'
import { useSettings } from '../context/SettingsContext'
import { formatCurrency, formatNumber } from '../utils/currency'
import './Customers.css'

function Customers() {
  const { settings } = useSettings()
  const [customers, setCustomers] = useState([])
  const [allCustomers, setAllCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    street: '',
    city: '',
    state_province: '',
    postal_code: '',
    country: 'Philippines',
    customer_type: 'regular',
    date_of_birth: '',
    gender: '',
    loyalty_points: 0,
    membership_status: 'none',
    preferred_payment_method: 'cash',
    notes: '',
  })

  useEffect(() => {
    loadCustomers()
  }, [])

  useEffect(() => {
    filterCustomers()
  }, [searchTerm, allCustomers])

  const loadCustomers = async () => {
    try {
      const response = await api.get('/customers/')
      const customersData = response.data.results || response.data
      setAllCustomers(customersData)
      filterCustomers(customersData)
    } catch (error) {
      console.error('Failed to load customers:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterCustomers = (customersToFilter = allCustomers) => {
    if (!searchTerm.trim()) {
      setCustomers(customersToFilter)
      return
    }

    const search = searchTerm.toLowerCase()
    const filtered = customersToFilter.filter((customer) => {
      const firstName = customer.first_name?.toLowerCase() || ''
      const lastName = customer.last_name?.toLowerCase() || ''
      const email = customer.email?.toLowerCase() || ''
      const phone = customer.phone?.toLowerCase() || ''
      
      return (
        firstName.includes(search) ||
        lastName.includes(search) ||
        email.includes(search) ||
        phone.includes(search)
      )
    })
    setCustomers(filtered)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      // validate email or phone
      if (!formData.email && !formData.phone) {
        alert('Either email address or phone number must be provided.')
        return
      }
      
      const submitData = { ...formData }
      // convert empty strings to null for optional fields
      if (!submitData.date_of_birth) submitData.date_of_birth = null
      if (!submitData.gender) submitData.gender = ''
      
      if (editingCustomer) {
        await api.patch(`/customers/${editingCustomer.id}/`, submitData)
      } else {
        await api.post('/customers/', submitData)
      }
      setShowModal(false)
      setEditingCustomer(null)
      resetFormData()
      loadCustomers()
    } catch (error) {
      console.error('Failed to save customer:', error)
      const errorMsg = error.response?.data?.email?.[0] || 
                       error.response?.data?.non_field_errors?.[0] ||
                       'Failed to save customer'
      alert(errorMsg)
    }
  }
  
  const resetFormData = () => {
    setFormData({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      street: '',
      city: '',
      state_province: '',
      postal_code: '',
      country: 'Philippines',
      customer_type: 'regular',
      date_of_birth: '',
      gender: '',
      loyalty_points: 0,
      membership_status: 'none',
      preferred_payment_method: 'cash',
      notes: '',
    })
  }

  const handleEdit = (customer) => {
    setEditingCustomer(customer)
    setFormData({
      first_name: customer.first_name || '',
      last_name: customer.last_name || '',
      email: customer.email || '',
      phone: customer.phone || '',
      street: customer.street || '',
      city: customer.city || '',
      state_province: customer.state_province || '',
      postal_code: customer.postal_code || '',
      country: customer.country || 'Philippines',
      customer_type: customer.customer_type || 'regular',
      date_of_birth: customer.date_of_birth || '',
      gender: customer.gender || '',
      loyalty_points: customer.loyalty_points || 0,
      membership_status: customer.membership_status || 'none',
      preferred_payment_method: customer.preferred_payment_method || 'cash',
      notes: customer.notes || '',
    })
    setShowModal(true)
  }
  
  const handleViewDetails = (customer) => {
    setSelectedCustomer(customer)
    setShowDetailModal(true)
  }
  
  const formatDate = (dateString) => {
    if (!dateString) return '-'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    })
  }
  
  const formatDateTime = (dateString) => {
    if (!dateString) return '-'
    const date = new Date(dateString)
    return date.toLocaleString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return
    try {
      await api.delete(`/customers/${id}/`)
      loadCustomers()
    } catch (error) {
      console.error('Failed to delete customer:', error)
      alert('Failed to delete customer')
    }
  }

  if (loading) {
    return <div className="loading">Loading customers...</div>
  }

  return (
    <div className="customers-page">
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <div className="header-actions">
          <div className="search-filter">
            <input
              type="text"
              placeholder="Search customers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
          <button
          onClick={() => {
            setEditingCustomer(null)
            resetFormData()
            setShowModal(true)
          }}
            className="btn-primary"
          >
            + Add Customer
          </button>
        </div>
      </div>

      {customers.length === 0 ? (
        <div className="empty-state">
          <p>No customers yet. Click "+ Add Customer" to create your first customer.</p>
        </div>
      ) : (
        <div className="customers-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>First Name</th>
                <th>Last Name</th>
                <th>Email / Phone</th>
                <th>Created At</th>
                <th>Updated At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td>{formatNumber(customer.id)}</td>
                  <td>{customer.first_name}</td>
                  <td>{customer.last_name}</td>
                  <td>
                    <div className="contact-info">
                      {customer.email && <div className="email">{customer.email}</div>}
                      {customer.phone && <div className="phone">{customer.phone}</div>}
                      {!customer.email && !customer.phone && '-'}
                    </div>
                  </td>
                  <td>{formatDateTime(customer.created_at)}</td>
                  <td>{formatDateTime(customer.updated_at)}</td>
                  <td>
                    <div className="action-buttons">
                      <button onClick={() => handleViewDetails(customer)} className="btn-view">
                        View
                      </button>
                      <button onClick={() => handleEdit(customer)} className="btn-edit">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(customer.id)} className="btn-delete">
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <h2>{editingCustomer ? 'Edit Customer' : 'Add Customer'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>First Name *</label>
                  <input
                    type="text"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Last Name *</label>
                  <input
                    type="text"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Email *</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="Required if no phone"
                  />
                </div>
                <div className="form-group">
                  <label>Phone *</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Required if no email"
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Customer Type</label>
                <select
                  value={formData.customer_type}
                  onChange={(e) => setFormData({ ...formData, customer_type: e.target.value })}
                >
                  <option value="regular">Regular</option>
                  <option value="vip">VIP</option>
                  <option value="wholesale">Wholesale</option>
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Date of Birth</label>
                  <input
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Gender</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  >
                    <option value="">Select...</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Loyalty Points</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.loyalty_points}
                    onChange={(e) => setFormData({ ...formData, loyalty_points: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="form-group">
                  <label>Membership Status</label>
                  <select
                    value={formData.membership_status}
                    onChange={(e) => setFormData({ ...formData, membership_status: e.target.value })}
                  >
                    <option value="none">None</option>
                    <option value="basic">Basic</option>
                    <option value="premium">Premium</option>
                    <option value="gold">Gold</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Preferred Payment Method</label>
                <select
                  value={formData.preferred_payment_method}
                  onChange={(e) => setFormData({ ...formData, preferred_payment_method: e.target.value })}
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="digital_wallet">Digital Wallet</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>
              <div className="form-group">
                <label>Notes / Special Instructions</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows="3"
                />
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingCustomer ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetailModal && selectedCustomer && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <h2>Customer Details - {selectedCustomer.full_name || `${selectedCustomer.first_name} ${selectedCustomer.last_name}`}</h2>
            <div className="customer-details">
              <div className="detail-section">
                <h3>Basic Information</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <label>Customer ID:</label>
                    <span>{selectedCustomer.id}</span>
                  </div>
                  <div className="detail-item">
                    <label>First Name:</label>
                    <span>{selectedCustomer.first_name}</span>
                  </div>
                  <div className="detail-item">
                    <label>Last Name:</label>
                    <span>{selectedCustomer.last_name}</span>
                  </div>
                  <div className="detail-item">
                    <label>Email:</label>
                    <span>{selectedCustomer.email || '-'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Phone:</label>
                    <span>{selectedCustomer.phone || '-'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Customer Type:</label>
                    <span className="badge">{selectedCustomer.customer_type || 'Regular'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Date of Birth:</label>
                    <span>{selectedCustomer.date_of_birth ? formatDate(selectedCustomer.date_of_birth) : '-'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Gender:</label>
                    <span>{selectedCustomer.gender || '-'}</span>
                  </div>
                </div>
              </div>

              <div className="detail-section">
                <h3>Address</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <label>Street:</label>
                    <span>{selectedCustomer.street || '-'}</span>
                  </div>
                  <div className="detail-item">
                    <label>City:</label>
                    <span>{selectedCustomer.city || '-'}</span>
                  </div>
                  <div className="detail-item">
                    <label>State/Province:</label>
                    <span>{selectedCustomer.state_province || '-'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Postal Code:</label>
                    <span>{selectedCustomer.postal_code || '-'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Country:</label>
                    <span>{selectedCustomer.country || '-'}</span>
                  </div>
                  <div className="detail-item full-width">
                    <label>Full Address:</label>
                    <span>{selectedCustomer.full_address || '-'}</span>
                  </div>
                </div>
              </div>

              <div className="detail-section">
                <h3>Loyalty & Membership</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <label>Loyalty Points:</label>
                    <span className="points">{formatNumber(selectedCustomer.loyalty_points || 0)}</span>
                  </div>
                  <div className="detail-item">
                    <label>Membership Status:</label>
                    <span className="badge">{selectedCustomer.membership_status || 'None'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Preferred Payment Method:</label>
                    <span>{selectedCustomer.preferred_payment_method || 'Cash'}</span>
                  </div>
                </div>
              </div>

              <div className="detail-section">
                <h3>Purchase History</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <label>Last Purchase Date:</label>
                    <span>{selectedCustomer.last_purchase_date ? formatDateTime(selectedCustomer.last_purchase_date) : 'No purchases yet'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Total Spend (Lifetime Value):</label>
                    <span className="total-spend">{formatCurrency(selectedCustomer.total_spend || 0, settings?.currency || 'PHP')}</span>
                  </div>
                </div>
              </div>

              {selectedCustomer.notes && (
                <div className="detail-section">
                  <h3>Notes / Special Instructions</h3>
                  <div className="notes-content">{selectedCustomer.notes}</div>
                </div>
              )}

              <div className="detail-section">
                <h3>Timestamps</h3>
                <div className="detail-grid">
                  <div className="detail-item">
                    <label>Created At:</label>
                    <span>{formatDateTime(selectedCustomer.created_at)}</span>
                  </div>
                  <div className="detail-item">
                    <label>Updated At:</label>
                    <span>{formatDateTime(selectedCustomer.updated_at)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" onClick={() => {
                setShowDetailModal(false)
                handleEdit(selectedCustomer)
                setShowModal(true)
              }} className="btn-primary">
                Edit Customer
              </button>
              <button type="button" onClick={() => setShowDetailModal(false)} className="btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Customers

