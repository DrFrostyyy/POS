import { useState, useEffect } from 'react'
import api from '../api/axios'
import { useSettings } from '../context/SettingsContext'
import { formatCurrency, formatNumber } from '../utils/currency'
import './POS.css'

function POS() {
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [categories, setCategories] = useState([])
  const [customer, setCustomer] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [discountType, setDiscountType] = useState('percentage')
  const [discountValue, setDiscountValue] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const { settings } = useSettings()

  useEffect(() => {
    loadProducts()
    loadCategories()
  }, [])

  const loadProducts = async () => {
    try {
      const params = { search: searchTerm }
      if (selectedCategory) params.category = selectedCategory
      const response = await api.get('/products/', { params })
      const productsData = response.data.results || response.data
      setProducts(productsData)
    } catch (error) {
      console.error('Failed to load products:', error)
    }
  }

  const loadCategories = async () => {
    try {
      const response = await api.get('/categories/')
      setCategories(response.data.results || response.data)
    } catch (error) {
      console.error('Failed to load categories:', error)
    }
  }

  useEffect(() => {
    loadProducts()
  }, [searchTerm, selectedCategory])

  const handleProductClick = (product) => {
    setSelectedProduct(product)
    setQuantity(1)
    setShowAddModal(true)
  }

  const confirmAddToCart = () => {
    if (!selectedProduct || quantity <= 0) return
    
    // check stock availability
    if (selectedProduct.stock_quantity < quantity) {
      alert(`Only ${formatNumber(selectedProduct.stock_quantity)} items available in stock.`)
      return
    }

    const existingItem = cart.find((item) => item.product.id === selectedProduct.id)
    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity
      if (selectedProduct.stock_quantity < newQuantity) {
        alert(`Only ${formatNumber(selectedProduct.stock_quantity)} items available in stock.`)
        return
      }
      setCart(
        cart.map((item) =>
          item.product.id === selectedProduct.id
            ? { ...item, quantity: newQuantity }
            : item
        )
      )
    } else {
      setCart([...cart, { product: selectedProduct, quantity: quantity, price: selectedProduct.price }])
    }
    
    setShowAddModal(false)
    setSelectedProduct(null)
    setQuantity(1)
  }

  const addToCart = (product) => {
    // This function is kept for backward compatibility but now opens modal
    handleProductClick(product)
  }

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      setCart(cart.filter((item) => item.product.id !== productId))
    } else {
      setCart(
        cart.map((item) =>
          item.product.id === productId ? { ...item, quantity } : item
        )
      )
    }
  }

  const removeFromCart = (productId) => {
    setCart(cart.filter((item) => item.product.id !== productId))
  }

  const calculateSubtotal = () => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  }

  const calculateDiscount = () => {
    const subtotal = calculateSubtotal()
    if (!discountValue || parseFloat(discountValue) <= 0) return 0
    
    if (discountType === 'percentage') {
      return subtotal * (parseFloat(discountValue) / 100)
    } else {
      return Math.min(parseFloat(discountValue), subtotal)
    }
  }

  const calculateTax = () => {
    const subtotal = calculateSubtotal()
    const discount = calculateDiscount()
    return (subtotal - discount) * ((settings?.tax_rate || 0) / 100)
  }

  const calculateTotal = () => {
    const subtotal = calculateSubtotal()
    const discount = calculateDiscount()
    const tax = calculateTax()
    return subtotal - discount + tax
  }

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert('Cart is empty!')
      return
    }

    try {
      const orderData = {
        customer: customer?.id || null,
        payment_method: paymentMethod,
        discount_type: discountValue && parseFloat(discountValue) > 0 ? discountType : null,
        discount_value: discountValue && parseFloat(discountValue) > 0 ? parseFloat(discountValue) : 0,
        items: cart.map((item) => ({
          product: item.product.id,
          quantity: item.quantity,
          price: item.price,
          discount: 0,
        })),
      }

      const response = await api.post('/orders/', orderData)
      
      // download receipt
      const receiptResponse = await api.get(`/orders/${response.data.id}/receipt/`, {
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([receiptResponse.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `receipt_${response.data.order_number}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()

      // clear cart
      setCart([])
      setCustomer(null)
      setDiscountValue('')
      alert('Order completed successfully!')
    } catch (error) {
      console.error('Checkout failed:', error)
      alert('Checkout failed: ' + (error.response?.data?.detail || 'Unknown error'))
    }
  }

  return (
    <div className="pos-container">
      <div className="pos-products">
        <div className="pos-header">
          <h2>Products</h2>
          <div className="pos-filters">
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="category-select"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="products-grid">
          {products.map((product) => (
            <div
              key={product.id}
              className="product-card"
              onClick={() => handleProductClick(product)}
            >
              <div className="product-name">{product.name}</div>
              <div className="product-price">{formatCurrency(product.price, settings?.currency || 'PHP')}</div>
              {product.stock_quantity > 0 && (
                <div className="product-stock">Stock: {formatNumber(product.stock_quantity)}</div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="pos-cart">
        <h2>Cart</h2>
        <div className="cart-items">
          {cart.length === 0 ? (
            <div className="empty-cart">Cart is empty</div>
          ) : (
            cart.map((item) => (
              <div key={item.product.id} className="cart-item">
                <div className="cart-item-info">
                  <div className="cart-item-name">{item.product.name}</div>
                  <div className="cart-item-price">{formatCurrency(item.price, settings?.currency || 'PHP')}</div>
                </div>
                <div className="cart-item-controls">
                  <button
                    onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                    className="qty-btn"
                  >
                    -
                  </button>
                  <span className="qty-value">{formatNumber(item.quantity)}</span>
                  <button
                    onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                    className="qty-btn"
                  >
                    +
                  </button>
                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    className="remove-btn"
                  >
                    ×
                  </button>
                </div>
                <div className="cart-item-subtotal">
                  {formatCurrency(item.price * item.quantity, settings?.currency || 'PHP')}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="cart-summary">
          <div className="summary-row">
            <span>Subtotal:</span>
            <span>{formatCurrency(calculateSubtotal(), settings?.currency || 'PHP')}</span>
          </div>
          {discountValue && parseFloat(discountValue) > 0 && (
            <div className="summary-row discount">
              <span>Discount ({discountType === 'percentage' ? `${discountValue}%` : formatCurrency(parseFloat(discountValue), settings?.currency || 'PHP')}):</span>
              <span>-{formatCurrency(calculateDiscount(), settings?.currency || 'PHP')}</span>
            </div>
          )}
          {settings?.tax_rate > 0 && (
            <div className="summary-row">
              <span>Tax ({settings.tax_rate}%):</span>
              <span>{formatCurrency(calculateTax(), settings?.currency || 'PHP')}</span>
            </div>
          )}
          <div className="summary-row total">
            <span>Total:</span>
            <span>{formatCurrency(calculateTotal(), settings?.currency || 'PHP')}</span>
          </div>
        </div>

        <div className="discount-section">
          <div className="discount-inputs">
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value)}
              className="discount-type-select"
            >
              <option value="percentage">%</option>
              <option value="fixed">Fixed</option>
            </select>
            <input
              type="number"
              step={discountType === 'percentage' ? '1' : '0.01'}
              min="0"
              placeholder={discountType === 'percentage' ? 'Discount %' : 'Discount Amount'}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="discount-input"
            />
            {discountValue && parseFloat(discountValue) > 0 && (
              <button
                type="button"
                onClick={() => setDiscountValue('')}
                className="remove-discount-btn"
                title="Remove discount"
              >
                ×
              </button>
            )}
          </div>
        </div>

        <div className="checkout-section">
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="payment-select"
          >
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="mobile">Mobile Payment</option>
          </select>
          <button onClick={handleCheckout} className="checkout-btn">
            Checkout
          </button>
        </div>
      </div>

      {showAddModal && selectedProduct && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content pos-add-modal" onClick={(e) => e.stopPropagation()}>
            <h2>Add to Cart</h2>
            <div className="add-product-info">
              <div className="product-info-name">{selectedProduct.name}</div>
              <div className="product-info-price">
                {formatCurrency(selectedProduct.price, settings?.currency || 'PHP')}
              </div>
              {selectedProduct.category_name && (
                <div className="product-info-category">
                  Category: {selectedProduct.category_name}
                </div>
              )}
              <div className="product-info-stock">
                Stock Available: {formatNumber(selectedProduct.stock_quantity)}
              </div>
            </div>
            <div className="quantity-selector">
              <label>Quantity:</label>
              <div className="quantity-controls">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="qty-btn-modal"
                  disabled={quantity <= 1}
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  max={selectedProduct.stock_quantity}
                  value={quantity}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 1
                    setQuantity(Math.max(1, Math.min(val, selectedProduct.stock_quantity)))
                  }}
                  className="quantity-input"
                />
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(selectedProduct.stock_quantity, quantity + 1))}
                  className="qty-btn-modal"
                  disabled={quantity >= selectedProduct.stock_quantity}
                >
                  +
                </button>
              </div>
              <div className="quantity-subtotal">
                Subtotal: {formatCurrency(selectedProduct.price * quantity, settings?.currency || 'PHP')}
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false)
                  setSelectedProduct(null)
                  setQuantity(1)
                }}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAddToCart}
                className="btn-primary"
                disabled={quantity <= 0 || quantity > selectedProduct.stock_quantity}
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default POS

