import React from 'react'
import ItemCard from './ItemCard'

const similar = [
  { id: '21', title: 'Robe fleurie', brand: 'H&M', size: 'M', condition: 'good', price: 1500, image: '/logo.svg' },
  { id: '22', title: 'Robe cocktail', brand: 'Zara', size: 'M', condition: 'like_new', price: 3500, image: '/logo.svg' }
]

export default function SimilarItems() {
  return (
    <div className="bg-white rounded-xl shadow p-6">
      <h4 className="font-semibold">Vêtements similaires</h4>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {similar.map((it) => (
          <ItemCard key={it.id} item={it} />
        ))}
      </div>
    </div>
  )
}
