/**
 * src/pages/LandingPage.jsx
 * Page d'accueil pour visiteurs non-connectés
 */

import React from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '../config/routes.config'

export default function LandingPage() {
  return (
    <div className="max-w-6xl mx-auto px-6 py-20">
      <div className="text-center mb-16">
        <h1 className="text-5xl font-bold text-dark mb-6">
          Échangez vos vêtements
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          Plateforme communautaire d'échange de vêtements responsables
        </p>
        <div className="flex gap-4 justify-center">
          <Link 
            to={ROUTES.SIGNUP}
            className="px-8 py-3 bg-sage text-white rounded-lg hover:bg-opacity-90 transition text-lg font-semibold"
          >
            S'inscrire
          </Link>
          <Link 
            to={ROUTES.LOGIN}
            className="px-8 py-3 border-2 border-sage text-sage rounded-lg hover:bg-sage hover:text-white transition text-lg font-semibold"
          >
            Se connecter
          </Link>
        </div>
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-20">
        <div className="text-center">
          <div className="text-4xl mb-4">♻️</div>
          <h3 className="text-xl font-semibold mb-2">Éco-responsable</h3>
          <p className="text-gray-600">
            Réduisez votre empreinte carbone en échangeant plutôt qu'en achetant
          </p>
        </div>
        <div className="text-center">
          <div className="text-4xl mb-4">👥</div>
          <h3 className="text-xl font-semibold mb-2">Communauté</h3>
          <p className="text-gray-600">
            Connectez-vous avec d'autres passionnés de mode et de durabilité
          </p>
        </div>
        <div className="text-center">
          <div className="text-4xl mb-4">🔒</div>
          <h3 className="text-xl font-semibold mb-2">Sécurisé</h3>
          <p className="text-gray-600">
            Système d'échange sécurisé avec vérification des utilisateurs
          </p>
        </div>
      </div>

      {/* CTA */}
      <div className="mt-20 bg-beige rounded-xl p-8 text-center">
        <h2 className="text-2xl font-semibold mb-4">Prêt à commencer?</h2>
        <p className="text-gray-600 mb-6">
          Inscrivez-vous gratuitement et commencez à échanger dès aujourd'hui
        </p>
        <Link 
          to={ROUTES.SIGNUP}
          className="inline-block px-8 py-3 bg-sage text-white rounded-lg hover:bg-opacity-90 transition font-semibold"
        >
          Créer un compte
        </Link>
      </div>
    </div>
  )
}
