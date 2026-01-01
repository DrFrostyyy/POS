import { useState, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import api from '../api/axios'
import './Layout.css'

function Layout() {
  const { logout, user } = useAuth()
  const { settings } = useSettings()
  const location = useLocation()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [showNotifications, setShowNotifications] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [searchQuery, setSearchQuery] = useState('')

  const isActive = (path) => location.pathname === path

  useEffect(() => {
    loadNotifications()
    const interval = setInterval(() => {
      setCurrentTime(new Date())
      loadNotifications()
    }, 60000) // Update every minute

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showNotifications && !event.target.closest('.notification-container')) {
        setShowNotifications(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showNotifications])

  const loadNotifications = async () => {
    try {
      // Check for low stock products
      const productsResponse = await api.get('/products/')
      const allProducts = productsResponse.data.results || productsResponse.data
      const lowStockItems = allProducts.filter(p => p.stock_quantity < 10 && p.stock_quantity > 0)

      // Get recent orders
      const ordersResponse = await api.get('/orders/', { params: { limit: 5 } })
      const recentOrders = ordersResponse.data.results || ordersResponse.data

      const newNotifications = []

      // Low stock notifications
      if (lowStockItems.length > 0) {
        newNotifications.push({
          id: 'low-stock',
          type: 'warning',
          title: `${lowStockItems.length} Product${lowStockItems.length > 1 ? 's' : ''} Low on Stock`,
          message: lowStockItems.slice(0, 3).map(p => p.name).join(', ') + (lowStockItems.length > 3 ? '...' : ''),
          timestamp: new Date(),
          action: () => navigate('/products'),
        })
      }

      // Recent order notifications (last 5 minutes)
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
      const recentOrder = recentOrders.find(order => {
        const orderDate = new Date(order.created_at)
        return orderDate > fiveMinutesAgo
      })

      if (recentOrder) {
        newNotifications.push({
          id: `order-${recentOrder.id}`,
          type: 'success',
          title: 'New Order Completed',
          message: `Order ${recentOrder.order_number} - ${recentOrder.total}`,
          timestamp: new Date(recentOrder.created_at),
          action: () => navigate('/orders'),
        })
      }

      setNotifications(newNotifications)
      setUnreadCount(newNotifications.length)
    } catch (error) {
      console.error('Failed to load notifications:', error)
    }
  }

  const handleNotificationClick = (notification) => {
    if (notification.action) {
      notification.action()
    }
    setShowNotifications(false)
  }

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
      setSearchQuery('')
    }
  }

  return (
    <div className="layout">
      <header className="top-header">
        <div className="header-content">
          <div className="header-left">
            <h1 className="store-title">{settings?.store_name || 'My Store'}</h1>
            <div className="current-time">
              {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
          <div className="header-center">
            <form onSubmit={handleSearch} className="search-form">
              <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
              />
            </form>
          </div>
          <div className="header-actions">
            <div className="notification-container">
              <button
                className="notification-btn"
                onClick={() => setShowNotifications(!showNotifications)}
                title="Notifications"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
                {unreadCount > 0 && (
                  <span className="notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                )}
              </button>
              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <h3>Notifications</h3>
                    {unreadCount > 0 && (
                      <button
                        className="mark-all-read"
                        onClick={() => setUnreadCount(0)}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <div className="notification-empty">No new notifications</div>
                    ) : (
                      notifications.map((notification) => (
                        <div
                          key={notification.id}
                          className={`notification-item ${notification.type}`}
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <div className="notification-icon">
                            {notification.type === 'warning' && (
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                                <line x1="12" y1="9" x2="12" y2="13"></line>
                                <line x1="12" y1="17" x2="12.01" y2="17"></line>
                              </svg>
                            )}
                            {notification.type === 'success' && (
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="20 6 9 17 4 12"></polyline>
                              </svg>
                            )}
                          </div>
                          <div className="notification-content">
                            <div className="notification-title">{notification.title}</div>
                            <div className="notification-message">{notification.message}</div>
                            <div className="notification-time">
                              {notification.timestamp.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="user-menu">
              <div className="user-info" onClick={() => navigate('/profile')} style={{ cursor: 'pointer' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <span>{user?.username || 'User'}</span>
              </div>
              <button onClick={logout} className="btn-logout-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                  <polyline points="16 17 21 12 16 7"></polyline>
                  <line x1="21" y1="12" x2="9" y2="12"></line>
                </svg>
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>
      <div className="layout-body">
        <nav className="sidebar">
          <ul className="nav-menu">
            <li>
              <Link to="/" className={isActive('/') ? 'active' : ''}>
                <span className="nav-icon"></span> Dashboard
              </Link>
            </li>
            <li>
              <Link to="/pos" className={isActive('/pos') ? 'active' : ''}>
                <span className="nav-icon"></span> POS
              </Link>
            </li>
            <li>
              <Link to="/products" className={isActive('/products') ? 'active' : ''}>
                <span className="nav-icon"></span> Products
              </Link>
            </li>
            <li>
              <Link to="/categories" className={isActive('/categories') ? 'active' : ''}>
                <span className="nav-icon"></span> Categories
              </Link>
            </li>
            <li>
              <Link to="/orders" className={isActive('/orders') ? 'active' : ''}>
                <span className="nav-icon"></span> Orders
              </Link>
            </li>
            <li>
              <Link to="/customers" className={isActive('/customers') ? 'active' : ''}>
                <span className="nav-icon"></span> Customers
              </Link>
            </li>
            <li>
              <Link to="/settings" className={isActive('/settings') ? 'active' : ''}>
                <span className="nav-icon"></span> Settings
              </Link>
            </li>
            <li>
              <Link to="/profile" className={isActive('/profile') ? 'active' : ''}>
                <span className="nav-icon"></span> Profile
              </Link>
            </li>
          </ul>
        </nav>
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default Layout

