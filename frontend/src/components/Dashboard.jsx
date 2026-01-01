import { useState, useEffect } from 'react'
import { Line, Bar } from 'react-chartjs-2'
import { formatNumber } from '../utils/currency'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import api from '../api/axios'
import { useSettings } from '../context/SettingsContext'
import { formatCurrency } from '../utils/currency'
import './Dashboard.css'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
)

function Dashboard() {
  const { settings } = useSettings()
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showDateFilter, setShowDateFilter] = useState(false)

  useEffect(() => {
    loadAnalytics()
  }, [])

  const loadAnalytics = async () => {
    try {
      const params = {}
      if (dateFrom) params.date_from = dateFrom
      if (dateTo) params.date_to = dateTo
      
      const response = await api.get('/orders/analytics/', { params })
      setAnalytics(response.data)
    } catch (error) {
      console.error('Failed to load analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDateFilter = () => {
    setLoading(true)
    setShowDateFilter(false)
    loadAnalyticsWithDates(dateFrom, dateTo)
  }

  const clearDateFilter = () => {
    setDateFrom('')
    setDateTo('')
    setLoading(true)
    setShowDateFilter(false)
    loadAnalytics()
  }

  const getQuickDateRange = (days) => {
    const today = new Date()
    const pastDate = new Date()
    pastDate.setDate(today.getDate() - days)
    
    const formatDate = (date) => {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    }
    
    const fromDate = formatDate(pastDate)
    const toDate = formatDate(today)
    
    setDateFrom(fromDate)
    setDateTo(toDate)
    setShowDateFilter(false)
    
    // load analytics with new dates
    setLoading(true)
    loadAnalyticsWithDates(fromDate, toDate)
  }

  const loadAnalyticsWithDates = async (from, to) => {
    try {
      const params = {}
      if (from) params.date_from = from
      if (to) params.date_to = to
      
      const response = await api.get('/orders/analytics/', { params })
      setAnalytics(response.data)
    } catch (error) {
      console.error('Failed to load analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading || !settings) {
    return <div className="loading">Loading dashboard...</div>
  }

  if (!analytics) {
    return <div className="error">Failed to load analytics</div>
  }

  const salesChartData = {
    labels: analytics.daily_sales.map((d) => {
      const date = new Date(d.date)
      return date.toLocaleDateString('en-US', { weekday: 'short' })
    }),
    datasets: [
      {
        label: 'Daily Sales',
        data: analytics.daily_sales.map((d) => d.total),
        borderColor: '#AA3939',
        backgroundColor: 'rgba(170, 57, 57, 0.1)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#AA3939',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7,
      },
    ],
  }

  const topProductsData = {
    labels: analytics.top_products.slice(0, 5).map((p) => {
      // truncate long product names
      const name = p.product__name || 'Unknown'
      return name.length > 15 ? name.substring(0, 15) + '...' : name
    }),
    datasets: [
      {
        label: 'Quantity Sold',
        data: analytics.top_products.slice(0, 5).map((p) => p.total_sold),
        backgroundColor: [
          'rgba(170, 57, 57, 0.8)',
          'rgba(128, 21, 21, 0.8)',
          'rgba(85, 0, 0, 0.8)',
          'rgba(170, 57, 57, 0.6)',
          'rgba(128, 21, 21, 0.6)',
        ],
        borderColor: [
          '#AA3939',
          '#801515',
          '#550000',
          '#AA3939',
          '#801515',
        ],
        borderWidth: 2,
        borderRadius: 8,
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top',
        labels: {
          usePointStyle: true,
          padding: 15,
          font: {
            size: 12,
            weight: '500',
          },
        },
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        padding: 12,
        titleFont: {
          size: 14,
          weight: 'bold',
        },
        bodyFont: {
          size: 13,
        },
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          maxRotation: 45,
          minRotation: 45,
          font: {
            size: 11,
          },
          padding: 10,
        },
      },
      y: {
        grid: {
          color: 'rgba(0, 0, 0, 0.05)',
          drawBorder: false,
        },
        ticks: {
          font: {
            size: 11,
          },
          padding: 10,
        },
      },
    },
  }

  const barChartOptions = {
    ...chartOptions,
    indexAxis: 'y',
    scales: {
      ...chartOptions.scales,
      x: {
        ...chartOptions.scales.x,
        ticks: {
          ...chartOptions.scales.x.ticks,
          maxRotation: 0,
          minRotation: 0,
        },
      },
    },
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div className="header-left">
          <h1 className="page-title">Dashboard</h1>
          <div className="dashboard-subtitle">Sales Overview & Analytics</div>
        </div>
        <div className="header-right">
          <div className="date-filter-container">
            <button
              className="date-filter-toggle"
              onClick={() => setShowDateFilter(!showDateFilter)}
            >
              <span className="filter-icon">⏱</span>
              <span>Date Filter</span>
            </button>
            {showDateFilter && (
              <div className="date-filter-dropdown">
                <div className="quick-filters">
                  <button onClick={() => getQuickDateRange(7)}>Last 7 Days</button>
                  <button onClick={() => getQuickDateRange(30)}>Last 30 Days</button>
                  <button onClick={() => getQuickDateRange(90)}>Last 90 Days</button>
                </div>
                <div className="custom-date-range">
                  <div className="date-input-group">
                    <label>From:</label>
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                    />
                  </div>
                  <div className="date-input-group">
                    <label>To:</label>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                    />
                  </div>
                  <div className="filter-actions">
                    <button onClick={handleDateFilter} className="apply-btn">Apply</button>
                    <button onClick={clearDateFilter} className="clear-btn">Clear</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card stat-card-primary">
          <div className="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-label">Today's Sales</div>
            <div className="stat-value">{formatCurrency(analytics.today.total, settings?.currency || 'PHP')}</div>
            <div className="stat-sub">{formatNumber(analytics.today.count)} orders</div>
          </div>
          <div className="stat-accent"></div>
        </div>
        <div className="stat-card stat-card-secondary">
          <div className="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
              <polyline points="17 6 23 6 23 12"></polyline>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-label">This Week</div>
            <div className="stat-value">{formatCurrency(analytics.week.total, settings?.currency || 'PHP')}</div>
            <div className="stat-sub">7 days period</div>
          </div>
          <div className="stat-accent"></div>
        </div>
        <div className="stat-card stat-card-tertiary">
          <div className="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="1" x2="12" y2="23"></line>
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-label">This Month</div>
            <div className="stat-value">{formatCurrency(analytics.month.total, settings?.currency || 'PHP')}</div>
            <div className="stat-sub">30 days period</div>
          </div>
          <div className="stat-accent"></div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card chart-card-line">
          <div className="chart-header">
            <div className="chart-title-wrapper">
              <div className="chart-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="22 6 13.5 14.5 8.5 9.5 2 16"></polyline>
                  <polyline points="16 6 22 6 22 12"></polyline>
                </svg>
              </div>
              <h3>Daily Sales Trend</h3>
            </div>
            <div className="chart-period">Last 7 Days</div>
          </div>
          <div className="chart-container">
            <Line data={salesChartData} options={chartOptions} />
          </div>
        </div>
        <div className="chart-card chart-card-bar">
          <div className="chart-header">
            <div className="chart-title-wrapper">
              <div className="chart-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
                  <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
                  <path d="M4 22h16"></path>
                  <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path>
                  <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path>
                  <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path>
                </svg>
              </div>
              <h3>Top Products</h3>
            </div>
            <div className="chart-period">This Week</div>
          </div>
          <div className="chart-container">
            <Bar data={topProductsData} options={barChartOptions} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard

