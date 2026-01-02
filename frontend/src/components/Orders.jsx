import { useState, useEffect } from 'react'
import api from '../api/axios'
import { useSettings } from '../context/SettingsContext'
import { formatCurrency, formatNumber } from '../utils/currency'
import './Orders.css'

function Orders() {
  const { settings } = useSettings()
  const [orders, setOrders] = useState([])
  const [allOrders, setAllOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [sortBy, setSortBy] = useState('date-newest')
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    loadOrders()
  }, [statusFilter, sortBy])

  useEffect(() => {
    filterOrders()
  }, [searchTerm, allOrders])

  const loadOrders = async () => {
    try {
      setLoading(true)
      const params = {}
      if (statusFilter) params.status = statusFilter
      if (sortBy) {
        // map frontend sort options to backend ordering
        const orderingMap = {
          'date-newest': '-created_at',
          'date-oldest': 'created_at',
          'total-high': '-total',
          'total-low': 'total',
          'customer': 'customer__first_name',
        }
        params.ordering = orderingMap[sortBy] || '-created_at'
      }
      const response = await api.get('/orders/', { params })
      const ordersData = response.data.results || response.data
      setAllOrders(ordersData)
      filterOrders(ordersData)
    } catch (error) {
      console.error('Failed to load orders:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterOrders = (ordersToFilter = allOrders) => {
    if (!searchTerm.trim()) {
      setOrders(ordersToFilter)
      return
    }

    const search = searchTerm.toLowerCase()
    const filtered = ordersToFilter.filter((order) => {
      const orderNumber = order.order_number?.toLowerCase() || ''
      const customerName = order.customer_name?.toLowerCase() || ''
      const customerEmail = order.customer_email?.toLowerCase() || ''
      const customerPhone = order.customer_phone?.toLowerCase() || ''
      
      return (
        orderNumber.includes(search) ||
        customerName.includes(search) ||
        customerEmail.includes(search) ||
        customerPhone.includes(search)
      )
    })
    setOrders(filtered)
  }

  const downloadReceipt = async (orderId, orderNumber) => {
    try {
      const response = await api.get(`/orders/${orderId}/receipt/`, {
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `receipt_${orderNumber}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (error) {
      console.error('Failed to download receipt:', error)
      alert('Failed to download receipt')
    }
  }

  const handleRefund = async (order) => {
    const reason = window.prompt('Enter refund reason (optional):')
    if (reason === null) return // user cancelled

    try {
      const response = await api.post(`/orders/${order.id}/refund/`, {
        reason: reason || '',
      })
      alert('Order refunded successfully. Stock has been restored.')
      loadOrders()
    } catch (error) {
      console.error('Failed to refund order:', error)
      alert('Failed to refund order: ' + (error.response?.data?.error || 'Unknown error'))
    }
  }

  if (loading) {
    return <div className="loading">Loading orders...</div>
  }

  return (
    <div className="orders-page">
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <div className="header-actions">
          <div className="header-filters">
            <div className="search-filter">
              <input
                type="text"
                placeholder="Search orders..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>
            <div className="status-filter">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="status-select"
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            <div className="sort-filter">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="sort-select"
              >
                <option value="date-newest">Sort by: Date (Newest)</option>
                <option value="date-oldest">Sort by: Date (Oldest)</option>
                <option value="total-high">Sort by: Total (High to Low)</option>
                <option value="total-low">Sort by: Total (Low to High)</option>
                <option value="customer">Sort by: Customer (A-Z)</option>
              </select>
            </div>
            {(searchTerm || statusFilter || sortBy !== 'date-newest') && (
              <button
                onClick={() => {
                  setSearchTerm('')
                  setStatusFilter('')
                  setSortBy('date-newest')
                }}
                className="clear-filters-btn"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="orders-table">
        <table>
          <thead>
            <tr>
              <th>Order #</th>
              <th>Date</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.order_number}</td>
                <td>{new Date(order.created_at).toLocaleString()}</td>
                <td>
                  {order.customer_name ? (
                    <div className="customer-info">
                      <div className="customer-name">{order.customer_name}</div>
                      {order.customer_email && <div className="customer-email">{order.customer_email}</div>}
                      {order.customer_phone && <div className="customer-phone">{order.customer_phone}</div>}
                    </div>
                  ) : (
                    'Walk-in'
                  )}
                </td>
                <td>
                  <div className="items-info">
                    <span className="items-count">{formatNumber(order.items?.length || 0)} items</span>
                    {order.items && order.items.length > 0 && (
                      <div className="items-preview">
                        {order.items.slice(0, 2).map((item, idx) => (
                          <span key={idx} className="item-name">{item.product_name}</span>
                        ))}
                        {order.items.length > 2 && <span className="more-items">+{order.items.length - 2} more</span>}
                      </div>
                    )}
                  </div>
                </td>
                <td>{formatCurrency(parseFloat(order.total), settings?.currency || 'PHP')}</td>
                <td>
                  <span className={`status ${order.status}`}>
                    {order.status}
                  </span>
                </td>
                <td>
                  <div className="action-buttons">
                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="btn-view"
                    >
                      View
                    </button>
                    <button
                      onClick={() => downloadReceipt(order.id, order.order_number)}
                      className="btn-download"
                    >
                      Receipt
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Order Details - {selectedOrder.order_number}</h2>
            <div className="order-details">
              <div className="detail-row">
                <span>Date:</span>
                <span>{new Date(selectedOrder.created_at).toLocaleString()}</span>
              </div>
              <div className="detail-row">
                <span>Customer:</span>
                <span>{selectedOrder.customer_name || 'Walk-in'}</span>
              </div>
              <div className="detail-row">
                <span>Payment Method:</span>
                <span>{selectedOrder.payment_method}</span>
              </div>
              <div className="detail-row">
                <span>Status:</span>
                <span className={`status ${selectedOrder.status}`}>
                  {selectedOrder.status}
                </span>
              </div>
            </div>
            <div className="order-items">
              <h3>Items</h3>
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Quantity</th>
                    <th>Price</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items?.map((item, idx) => (
                    <tr key={idx}>
                      <td>{item.product_name}</td>
                      <td>{formatNumber(item.quantity)}</td>
                      <td>{formatCurrency(parseFloat(item.price), settings?.currency || 'PHP')}</td>
                      <td>{formatCurrency(parseFloat(item.subtotal), settings?.currency || 'PHP')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="order-totals">
              <div className="total-row">
                <span>Subtotal:</span>
                <span>{formatCurrency(parseFloat(selectedOrder.subtotal), settings?.currency || 'PHP')}</span>
              </div>
              {selectedOrder.discount_amount > 0 && (
                <div className="total-row discount">
                  <span>Discount ({selectedOrder.discount_type === 'percentage' ? `${selectedOrder.discount_value}%` : formatCurrency(parseFloat(selectedOrder.discount_value), settings?.currency || 'PHP')}):</span>
                  <span>-{formatCurrency(parseFloat(selectedOrder.discount_amount), settings?.currency || 'PHP')}</span>
                </div>
              )}
              {selectedOrder.tax_amount > 0 && (
                <div className="total-row">
                  <span>Tax:</span>
                  <span>{formatCurrency(parseFloat(selectedOrder.tax_amount), settings?.currency || 'PHP')}</span>
                </div>
              )}
              <div className="total-row final">
                <span>Total:</span>
                <span>{formatCurrency(parseFloat(selectedOrder.total), settings?.currency || 'PHP')}</span>
              </div>
            </div>
            <div className="modal-actions">
              {selectedOrder.status === 'completed' && (
                <button
                  onClick={() => {
                    handleRefund(selectedOrder)
                    setSelectedOrder(null)
                  }}
                  className="btn-refund"
                >
                  Process Refund
                </button>
              )}
              <button
                onClick={() => downloadReceipt(selectedOrder.id, selectedOrder.order_number)}
                className="btn-primary"
              >
                Download Receipt
              </button>
              <button onClick={() => setSelectedOrder(null)} className="btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Orders

