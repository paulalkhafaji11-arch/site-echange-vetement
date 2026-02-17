import React, { useState, useEffect } from 'react'

const SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '34', '36', '38', '40', '42', '44', '46', '48', '50', 'TU']
const CONDITIONS = [
  { value: 'neuf', label: 'Neuf' },
  { value: 'tres_bon_etat', label: 'Très bon état' },
  { value: 'bon_etat', label: 'Bon état' },
  { value: 'correct', label: 'Correct' }
]
const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Plus récent' },
  { value: 'prix:asc', label: 'Prix: bas à haut' },
  { value: 'prix:desc', label: 'Prix: haut à bas' }
]

export default function FilterPanel({ onFilterChange, filters = {} }) {
  const [collapsed, setCollapsed] = useState(false)
  const [localFilters, setLocalFilters] = useState({
    marque: filters.marque || '',
    taille: filters.taille || '',
    etat: filters.etat || '',
    minPrix: filters.minPrix || '',
    maxPrix: filters.maxPrix || '',
    disponibleEchange: filters.disponibleEchange === 'true' || false,
    sort: filters.sort || 'createdAt:desc'
  })
  const [brands, setBrands] = useState([])
  const [loadingBrands, setLoadingBrands] = useState(false)

  // Fetch unique brands on component mount
  useEffect(() => {
    fetchFilterStats()
  }, [])

  const fetchFilterStats = async () => {
    try {
      setLoadingBrands(true)
      const token = localStorage.getItem('token')
      const res = await fetch('/api/v1/items/stats/filters', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })

      if (res.ok) {
        const data = await res.json()
        setBrands(data.data.brands || [])
      }
    } catch (err) {
      console.error('Failed to fetch filter stats:', err)
    } finally {
      setLoadingBrands(false)
    }
  }

  const handleFilterChange = (key, value) => {
    const updatedFilters = { ...localFilters, [key]: value }
    setLocalFilters(updatedFilters)
    
    // Build query object only with non-empty values
    const queryFilters = {}
    if (updatedFilters.marque) queryFilters.marque = updatedFilters.marque
    if (updatedFilters.taille) queryFilters.taille = updatedFilters.taille
    if (updatedFilters.etat) queryFilters.etat = updatedFilters.etat
    if (updatedFilters.minPrix) queryFilters.minPrix = updatedFilters.minPrix
    if (updatedFilters.maxPrix) queryFilters.maxPrix = updatedFilters.maxPrix
    if (updatedFilters.disponibleEchange) queryFilters.disponibleEchange = 'true'
    queryFilters.sort = updatedFilters.sort

    onFilterChange(queryFilters)
  }

  const handleReset = () => {
    const resetFilters = {
      marque: '',
      taille: '',
      etat: '',
      minPrix: '',
      maxPrix: '',
      disponibleEchange: false,
      sort: 'createdAt:desc'
    }
    setLocalFilters(resetFilters)
    onFilterChange({ sort: 'createdAt:desc' })
  }

  const activeFilterCount = [
    localFilters.marque,
    localFilters.taille,
    localFilters.etat,
    localFilters.minPrix,
    localFilters.maxPrix,
    localFilters.disponibleEchange
  ].filter(Boolean).length

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center gap-2 w-full text-left"
        >
          <h3 className="text-lg font-semibold text-gray-900">Filtres</h3>
          {activeFilterCount > 0 && (
            <span className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-full">
              {activeFilterCount}
            </span>
          )}
          <span className="ml-auto text-gray-500">
            {collapsed ? '▶' : '▼'}
          </span>
        </button>
      </div>

      {!collapsed && (
        <div className="space-y-6">
          {/* Tri */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">Tri</label>
            <select
              value={localFilters.sort}
              onChange={(e) => handleFilterChange('sort', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Marque */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">Marque</label>
            <select
              value={localFilters.marque}
              onChange={(e) => handleFilterChange('marque', e.target.value)}
              disabled={loadingBrands}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100"
            >
              <option value="">Toutes les marques</option>
              {brands.map((brand) => (
                <option key={brand} value={brand}>
                  {brand}
                </option>
              ))}
            </select>
          </div>

          {/* Taille */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">Taille</label>
            <select
              value={localFilters.taille}
              onChange={(e) => handleFilterChange('taille', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">Toutes les tailles</option>
              {SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          {/* État */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">État</label>
            <select
              value={localFilters.etat}
              onChange={(e) => handleFilterChange('etat', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">Tous les états</option>
              {CONDITIONS.map((cond) => (
                <option key={cond.value} value={cond.value}>
                  {cond.label}
                </option>
              ))}
            </select>
          </div>

          {/* Fourchette de prix */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">Prix (€)</label>
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                placeholder="Min"
                value={localFilters.minPrix}
                onChange={(e) => handleFilterChange('minPrix', e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <span className="flex items-center text-gray-500">-</span>
              <input
                type="number"
                min="0"
                placeholder="Max"
                value={localFilters.maxPrix}
                onChange={(e) => handleFilterChange('maxPrix', e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          {/* Uniquement échangeables */}
          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={localFilters.disponibleEchange}
                onChange={(e) => handleFilterChange('disponibleEchange', e.target.checked)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm font-semibold text-gray-700">Uniquement les articles échangeables</span>
            </label>
          </div>

          {/* Reset Button */}
          {activeFilterCount > 0 && (
            <button
              onClick={handleReset}
              className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium text-sm"
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>
      )}
    </div>
  )
}
