/**
 * src/pages/NotFoundPage.jsx
 * Page 404 - Route non trouvée
 */

import React from 'react'
import { Link } from 'react-router-dom'
import Header from '../components/Header'

export default function NotFoundPage() {
  return (
    <div>
      <Header />
      <main className="max-w-6xl mx-auto px-6 py-20 text-center">
        <h1 className="text-6xl font-bold text-gray-300 mb-4">404</h1>
        <h2 className="text-3xl font-semibold text-dark mb-4">Page non trouvée</h2>
        <p className="text-gray-600 mb-8 text-lg">
          Désolé, la page que vous recherchez n'existe pas.
        </p>
        <div className="flex gap-4 justify-center">
          <Link to="/" className="px-6 py-3 bg-sage text-white rounded-lg hover:bg-opacity-90 transition">
            Aller à l'accueil
          </Link>
          <Link to="/items" className="px-6 py-3 border border-sage text-sage rounded-lg hover:bg-sage hover:text-white transition">
            Parcourir les articles
          </Link>
        </div>
      </main>
    </div>
  )
}
