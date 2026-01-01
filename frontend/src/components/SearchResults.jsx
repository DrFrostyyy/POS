import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import api from '../api/axios'
import { formatCurrency, formatNumber } from '../utils/currency'
import { useSettings } from '../context/SettingsContext'
import './SearchResults.css'

function SearchResults() {
  const { settings } = useSettings()
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q') || ''
  const [results, setResults] = useState({
    products: [],
    customers: [],
    orders: []
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (query) {
      searchAll(query)
    } else {
      setLoading(false)
    }
  }, [query])

  const searchAll = async (searchQuery) => {
    setLoading(true)
    try {
      const [productsRes, customersRes, ordersRes] = await Promise.all([
        api.get('/products/', { params: { search: searchQuery } }),
        api.get('/customers/', { params: { search: searchQuery } }),
        api.get('/orders/', { params: { search: searchQuery } })
      ])
      
      setResults({
        products: productsRes.data.results || productsRes.data || [],
        customers: customersRes.data.results || customersRes.data || [],
        orders: ordersRes.data.results || ordersRes.data || []
      })
    } catch (error) {
      console.error('Search failed:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="loading">Searching...</div>
  }

  const totalResults = results.products.length + results.customers.length + results.orders.length

  return (
    <div className="search-results-page">
      <h1 className="page-title">Search Results</h1>
      <div className="search-query">
        <p>Results for: <strong>"{query}"</strong> ({formatNumber(totalResults)} found)</p>
      </div>

      {totalResults === 0 ? (
        <div className="no-results">
          <p>No results found for "{query}"</p>
          <p className="suggestions">Try searching for products, customers, or order numbers</p>
        </div>
      ) : (
        <div className="results-container">
          {results.products.length > 0 && (
            <div className="result-section">
              <h2>Products ({results.products.length})</h2>
              <div className="results-grid">
                {results.products.map((product) => (
                  <Link key={product.id} to={`/products`} className="result-card">
                    <div className="result-card-header">
                      <h3>{product.name}</h3>
                      <span className="result-badge product">Product</span>
                    </div>
                    <div className="result-card-body">
                      <p><strong>Price:</strong> {formatCurrency(product.price, settings?.currency || 'PHP')}</p>
                      <p><strong>Stock:</strong> {formatNumber(product.stock_quantity)}</p>
                      {product.category_name && <p><strong>Category:</strong> {product.category_name}</p>}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {results.customers.length > 0 && (
            <div className="result-section">
              <h2>Customers ({results.customers.length})</h2>
              <div className="results-grid">
                {results.customers.map((customer) => (
                  <Link key={customer.id} to={`/customers`} className="result-card">
                    <div className="result-card-header">
                      <h3>{customer.first_name} {customer.last_name}</h3>
                      <span className="result-badge customer">Customer</span>
                    </div>
                    <div className="result-card-body">
                      {customer.email && <p><strong>Email:</strong> {customer.email}</p>}
                      {customer.phone && <p><strong>Phone:</strong> {customer.phone}</p>}
                      {customer.customer_type && <p><strong>Type:</strong> {customer.customer_type}</p>}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {results.orders.length > 0 && (
            <div className="result-section">
              <h2>Orders ({results.orders.length})</h2>
              <div className="results-grid">
                {results.orders.map((order) => (
                  <Link key={order.id} to={`/orders`} className="result-card">
                    <div className="result-card-header">
                      <h3>Order #{order.order_number}</h3>
                      <span className="result-badge order">Order</span>
                    </div>
                    <div className="result-card-body">
                      <p><strong>Date:</strong> {new Date(order.created_at).toLocaleDateString()}</p>
                      <p><strong>Customer:</strong> {order.customer_name || 'Walk-in'}</p>
                      <p><strong>Total:</strong> {formatCurrency(order.total, settings?.currency || 'PHP')}</p>
                      <p><strong>Status:</strong> <span className={`status ${order.status}`}>{order.status}</span></p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default SearchResults

