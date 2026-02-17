import React from 'react'
import { Link } from 'react-router-dom'

function formatPrice(cents) {
  if (typeof cents !== 'number') return ''
  return (cents / 100).toFixed(2) + ' €'
}

function getMatchScoreColor(score) {
  if (score >= 85) return 'bg-green-100 text-green-800'
  if (score >= 70) return 'bg-blue-100 text-blue-800'
  if (score >= 55) return 'bg-yellow-100 text-yellow-800'
  return 'bg-gray-100 text-gray-800'
}

function getMatchScoreLabel(score) {
  if (score >= 85) return 'Excellent'
  if (score >= 70) return 'Bon'
  if (score >= 55) return 'Correct'
  return 'Faible'
}

export default function MatchingItems({ items = [], onProposalClick, loading = false, error = null }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-gray-200 rounded-lg h-56 animate-pulse" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">
        {error}
      </div>
    )
  }

  if (!items || items.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        Aucun article équivalent trouvé
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {items.map((item) => (
        <div key={item._id} className="bg-white rounded-lg shadow overflow-hidden hover:shadow-md transition-shadow">
          <Link to={`/items/${item._id}`} className="block">
            <div className="h-32 bg-gray-100 flex items-center justify-center relative">
              {item.image && (
                <img 
                  src={item.image} 
                  alt={item.titre} 
                  className="h-28 object-contain"
                />
              )}
              {/* Match score badge */}
              {item.matchScore !== undefined && (
                <div className={`absolute top-2 right-2 px-2 py-1 rounded text-xs font-semibold ${getMatchScoreColor(item.matchScore)}`}>
                  {item.matchScore.toFixed(0)}%
                </div>
              )}
            </div>
            <div className="p-3">
              <div className="font-medium text-sm line-clamp-2">{item.titre}</div>
              <div className="text-xs text-gray-500 mt-1">{item.marque}</div>
              <div className="text-xs text-gray-500">{item.taille}</div>
              
              {/* Match indicator badge */}
              {item.matchScore !== undefined && (
                <div className="mt-2 inline-block">
                  <span className={`text-xs px-2 py-1 rounded ${getMatchScoreColor(item.matchScore)}`}>
                    {getMatchScoreLabel(item.matchScore)}
                  </span>
                </div>
              )}
              
              <div className="mt-2 flex items-center justify-between">
                <div className="text-sage font-semibold text-sm">{formatPrice(item.prix)}</div>
              </div>
            </div>
          </Link>
          
          {/* Propose exchange button */}
          {onProposalClick && (
            <button
              onClick={() => onProposalClick(item)}
              className="w-full bg-beige hover:bg-sage text-white text-sm py-2 transition-colors"
            >
              Proposer
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
