import React from 'react'
import BadgeList from './BadgeList'

export default function OwnerProfile({ owner }) {
  return (
    <div className="bg-white rounded-xl shadow p-6">
      <div className="flex items-center space-x-4">
        <img src="/logo.svg" alt="owner" className="w-20 h-20 rounded-full border-2 border-beige" />
        <div>
          <div className="font-semibold">{owner.name}</div>
          <div className="text-sm text-gray-500">{owner.reviews} avis • <span className="text-sage">{owner.rating}</span></div>
        </div>
      </div>

      <div className="mt-3">
        <BadgeList userId={owner.id} />
      </div>

      <div className="mt-4">
        <button className="w-full px-4 py-2 bg-sage text-white rounded-lg">Contacter le propriétaire</button>
      </div>
    </div>
  )
}
