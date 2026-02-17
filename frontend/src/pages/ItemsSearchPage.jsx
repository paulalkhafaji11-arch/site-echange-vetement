import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import Header from '../components/Header'
import ItemCard from '../components/ItemCard'
import FilterPanel from '../components/FilterPanel'

export default function ItemsSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [filters, setFilters] = useState({})

  useEffect(() => {
    // Load initial filters from URL
    const initialFilters = {
      marque: searchParams.get('marque') || '',
      taille: searchParams.get('taille') || '',
      etat: searchParams.get('etat') || '',
      minPrix: searchParams.get('minPrix') || '',
      maxPrix: searchParams.get('maxPrix') || '',
      disponibleEchange: searchParams.get('disponibleEchange') === 'true',
      sort: searchParams.get('sort') || 'createdAt:desc'
    }
    setFilters(initialFilters)
  }, [])

  useEffect(() => {
    fetchItems()
  }, [searchParams, page])

  const fetchItems = async () => {
    try {
      setLoading(true)
      setError('')

      const params = new URLSearchParams()
      
      // Add all search params
      searchParams.forEach((value, key) => {
        if (value) params.append(key, value)
      })
      
      // Add pagination
      params.append('page', page)
      params.append('limit', 20)

      const token = localStorage.getItem('token')
      const res = await fetch(`/api/v1/items?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })

      if (!res.ok) {
        throw new Error('Failed to fetch items')
      }

      const data = await res.json()
      setItems(data.data || [])
      setTotalPages(data.meta?.pages || 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (newFilters) => {
    const params = new URLSearchParams()
    
    // Add all non-empty filters to URL
    Object.entries(newFilters).forEach(([key, value]) => {
      if (value) {
        params.append(key, value)
      }
    })

    setSearchParams(params)
    setPage(1) // Reset to page 1 when filters change
  }

  const handlePageChange = (newPage) => {
    setPage(newPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div>
      <Header />

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Articles à découvrir</h1>
          <p className="text-gray-600">
            {items.length > 0 
              ? `${items.length} articles trouvés` 
              : 'Aucun article ne correspond à vos critères'}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Filters */}
          <aside className="lg:col-span-1">
            <FilterPanel onFilterChange={handleFilterChange} filters={filters} />
          </aside>

          {/* Items Grid */}
          <section className="lg:col-span-3">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="inline-block animate-spin h-8 w-8 text-blue-600 mb-4">
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <p className="text-gray-500">Chargement des articles...</p>
                </div>
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-lg">
                <p className="text-gray-600 mb-4">Aucun article ne correspond à vos critères de recherche</p>
                <button
                  onClick={() => {
                    setSearchParams('')
                    setPage(1)
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                  {items.map((item) => (
                    <ItemCard key={item._id} item={item} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-8 border-t">
                    <button
                      onClick={() => handlePageChange(Math.max(1, page - 1))}
                      disabled={page === 1}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      ← Précédent
                    </button>

                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`w-10 h-10 rounded-lg font-medium transition ${
                            pageNum === page
                              ? 'bg-blue-600 text-white'
                              : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => handlePageChange(Math.min(totalPages, page + 1))}
                      disabled={page === totalPages}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Suivant →
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>

      <footer className="border-t mt-12 bg-gray-50">
        <div className="max-w-6xl mx-auto px-6 py-6 text-sm text-gray-500">
          © {new Date().getFullYear()} Swap Clothes — Éco-responsable
        </div>
      </footer>
    </div>
  )
}
