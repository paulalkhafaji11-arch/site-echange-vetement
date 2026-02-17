import React, { useState, useEffect } from 'react'

const BADGE_ICONS = {
  verified: '✓',
  ten_exchanges: '🔄',
  five_stars: '⭐',
  top_trader: '👑'
}

const BADGE_LABELS = {
  verified: 'Utilisateur vérifié',
  ten_exchanges: '10 échanges réussis',
  five_stars: '5 étoiles',
  top_trader: 'Top échangeur du mois'
}

const BADGE_COLORS = {
  verified: 'bg-blue-100 text-blue-800',
  ten_exchanges: 'bg-green-100 text-green-800',
  five_stars: 'bg-yellow-100 text-yellow-800',
  top_trader: 'bg-purple-100 text-purple-800'
}

export default function BadgeList({ userId }) {
  const [badges, setBadges] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Fetch badges from API
    if (userId) {
      fetch(`/api/v1/users/${userId}/badges`)
        .then((res) => res.json())
        .then((data) => {
          setBadges(data.data || [])
          setLoading(false)
        })
        .catch((err) => {
          console.error('Failed to fetch badges', err)
          setLoading(false)
        })
    }
  }, [userId])

  if (loading) return <div className="text-sm text-gray-500">Chargement des badges...</div>

  if (badges.length === 0) return null

  return (
    <div className="flex items-center space-x-2">
      {badges.map((badge) => (
        <div
          key={badge.code}
          className={`flex items-center space-x-1 px-2 py-1 rounded-full text-sm font-medium ${
            BADGE_COLORS[badge.code] || 'bg-gray-100 text-gray-800'
          }`}
          title={badge.description}
        >
          <span>{BADGE_ICONS[badge.code] || '✨'}</span>
          <span className="hidden sm:inline">{BADGE_LABELS[badge.code] || badge.name}</span>
        </div>
      ))}
    </div>
  )
}
