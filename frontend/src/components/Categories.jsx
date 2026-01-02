import { useState, useEffect } from 'react'
import api from '../api/axios'
import './Categories.css'

function Categories() {
  const [categories, setCategories] = useState([])
  const [allCategories, setAllCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [editingCategory, setEditingCategory] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  })

  useEffect(() => {
    loadCategories()
  }, [])

  useEffect(() => {
    filterCategories()
  }, [searchTerm, allCategories])

  const loadCategories = async () => {
    try {
      const response = await api.get('/categories/')
      const categoriesData = response.data.results || response.data
      setAllCategories(categoriesData)
      filterCategories(categoriesData)
    } catch (error) {
      console.error('Failed to load categories:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterCategories = (categoriesToFilter = allCategories) => {
    if (!searchTerm.trim()) {
      setCategories(categoriesToFilter)
      return
    }

    const search = searchTerm.toLowerCase()
    const filtered = categoriesToFilter.filter((category) => {
      const name = category.name?.toLowerCase() || ''
      const description = category.description?.toLowerCase() || ''
      
      return name.includes(search) || description.includes(search)
    })
    setCategories(filtered)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingCategory) {
        await api.patch(`/categories/${editingCategory.id}/`, formData)
      } else {
        await api.post('/categories/', formData)
      }
      setShowModal(false)
      setEditingCategory(null)
      setFormData({ name: '', description: '' })
      loadCategories()
    } catch (error) {
      console.error('Failed to save category:', error)
      alert('Failed to save category')
    }
  }

  const handleEdit = (category) => {
    setEditingCategory(category)
    setFormData({
      name: category.name,
      description: category.description || '',
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return
    try {
      await api.delete(`/categories/${id}/`)
      loadCategories()
    } catch (error) {
      console.error('Failed to delete category:', error)
      alert('Failed to delete category')
    }
  }

  if (loading) {
    return <div className="loading">Loading categories...</div>
  }

  return (
    <div className="categories-page">
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <div className="header-actions">
          <div className="search-filter">
            <input
              type="text"
              placeholder="Search categories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
          <button
            onClick={() => {
              setEditingCategory(null)
              setFormData({ name: '', description: '' })
              setShowModal(true)
            }}
            className="btn-primary"
          >
            + Add Category
          </button>
        </div>
      </div>

      <div className="categories-grid">
        {categories.map((category) => (
          <div key={category.id} className="category-card">
            <h3>{category.name}</h3>
            {category.description && <p>{category.description}</p>}
            <div className="category-actions">
              <button onClick={() => handleEdit(category)} className="btn-edit">
                Edit
              </button>
              <button onClick={() => handleDelete(category.id)} className="btn-delete">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{editingCategory ? 'Edit Category' : 'Add Category'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingCategory ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Categories

