/**
 * src/components/ErrorBoundary.jsx
 * Rattrape les erreurs React et affiche fallback UI
 * 
 * Empêche l'appli entière de crasher
 */

import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    // En production: envoyer à service de logging
    console.error('Error caught by boundary:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-offwhite flex items-center justify-center px-6">
          <div className="max-w-md text-center">
            <h1 className="text-3xl font-bold text-red-600 mb-4">Oups!</h1>
            <p className="text-gray-600 mb-6">
              Une erreur est survenue. Veuillez rafraîchir la page.
            </p>
            <details className="mb-6 text-left bg-red-50 p-4 rounded text-sm text-red-800">
              <summary className="cursor-pointer font-semibold mb-2">
                Détails technique (dev only)
              </summary>
              <pre className="whitespace-pre-wrap break-words overflow-auto">
                {this.state.error?.toString()}
              </pre>
            </details>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-sage text-white rounded-lg hover:bg-opacity-90"
            >
              Rafraîchir la page
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
