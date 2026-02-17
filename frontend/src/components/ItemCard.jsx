import React from 'react'
import { Link } from 'react-router-dom'

function formatPrice(cents) {
  if (typeof cents !== 'number') return ''
  return (cents / 100).toFixed(2) + ' €'
}

export default function ItemCard({ item }) {
  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <Link to={`/items/${item.id}`} className="block">
        <div className="h-40 bg-gray-100 flex items-center justify-center">
          <img src={item.image} alt={item.title} className="h-32 object-contain" />
        </div>
        <div className="p-4">
          <div className="font-medium">{item.title}</div>
          <div className="text-sm text-gray-500">{item.brand} • {item.size}</div>
          <div className="mt-2 flex items-center justify-between">
            <div className="text-sage font-semibold">{formatPrice(item.price)}</div>
            <div className="px-3 py-1 text-sm bg-beige rounded">Voir</div>
          </div>
        </div>
      </Link>
    </div>
  )
}
