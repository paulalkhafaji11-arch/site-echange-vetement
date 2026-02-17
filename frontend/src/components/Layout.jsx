/**
 * src/components/Layout.jsx
 * Layout global avec Header et Footer
 * Évite duplication de code dans chaque page
 */

import React from 'react'
import Header from './Header'

export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-offwhite text-dark flex flex-col">
      <Header />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  )
}

function Footer() {
  return (
    <footer className="border-t mt-12 bg-gray-50">
      <div className="max-w-6xl mx-auto px-6 py-6 text-sm text-gray-500">
        © {new Date().getFullYear()} Swap Clothes — Plateforme d'échange éco-responsable
      </div>
    </footer>
  )
}
