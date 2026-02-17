/**
 * src/main.jsx
 * Point d'entrée React
 * 
 * Architecture:
 * - BrowserRouter: au niveau top (best practice)
 * - AuthProvider: Context pour authentification globale
 * - App: Composant principal
 * 
 * Avantage: Peut tester App sans BrowserRouter, meilleure testabilité
 */

import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
