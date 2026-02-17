import React, { Suspense, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import ErrorBoundary from './components/ErrorBoundary'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import { ROUTES } from './config/routes.config'

// Lazy load pages pour code splitting
const LandingPage = React.lazy(() => import('./pages/LandingPage'))
const LoginPage = React.lazy(() => import('./pages/LoginPage'))
const SignupPage = React.lazy(() => import('./pages/SignupPage'))
const ProfilePage = React.lazy(() => import('./pages/ProfilePage'))
const ItemsSearchPage = React.lazy(() => import('./pages/ItemsSearchPage'))
const ItemDetailPage = React.lazy(() => import('./pages/ItemDetailPage'))
const ExchangesPage = React.lazy(() => import('./pages/ExchangesPage'))
const ExchangeDetailPage = React.lazy(() => import('./pages/ExchangeDetailPage'))
const AddItemPage = React.lazy(() => import('./pages/AddItemPage'))
const MessagesPage = React.lazy(() => import('./pages/MessagesPage'))
const NotFoundPage = React.lazy(() => import('./pages/NotFoundPage'))

// Loading state global
function PageLoader() {
  return (
    <Layout>
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-sage"></div>
          <p className="mt-4 text-gray-600">Chargement de la page...</p>
        </div>
      </div>
    </Layout>
  )
}

/**
 * App.jsx refactorisé
 * 
 * Architecture:
 * - ErrorBoundary: Rattrape les crashes
 * - AuthContext: Gestion authentification
 * - Lazy loading: Code splitting par route
 * - ProtectedRoute: Routes privées
 * - Layout: Layout global
 */
export default function App() {
  const { isAuthenticated, loading: authLoading } = useAuth()

  // Afficher loader pendant que l'auth se valide
  if (authLoading) {
    return <PageLoader />
  }

  return (
    <ErrorBoundary>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* ========== PUBLIC ROUTES ========== */}
          
          {/* Home page - différent si connecté ou pas */}
          <Route 
            path={ROUTES.HOME} 
            element={
              isAuthenticated ? (
                <Navigate to={ROUTES.ITEMS} replace />
              ) : (
                <Layout>
                  <LandingPage />
                </Layout>
              )
            } 
          />
          
          {/* Auth routes */}
          <Route 
            path={ROUTES.LOGIN} 
            element={
              isAuthenticated ? (
                <Navigate to={ROUTES.ITEMS} replace />
              ) : (
                <LoginPage />
              )
            } 
          />
          
          <Route 
            path={ROUTES.SIGNUP} 
            element={
              isAuthenticated ? (
                <Navigate to={ROUTES.ITEMS} replace />
              ) : (
                <SignupPage />
              )
            } 
          />
          
          {/* Items browsing (public) */}
          <Route 
            path={ROUTES.ITEMS} 
            element={
              <Layout>
                <ItemsSearchPage />
              </Layout>
            } 
          />
          
          <Route 
            path={ROUTES.ITEM_DETAIL} 
            element={
              <Layout>
                <ItemDetailPage />
              </Layout>
            } 
          />

          {/* ========== PROTECTED ROUTES ========== */}
          
          {/* Profile */}
          <Route 
            path={ROUTES.PROFILE} 
            element={
              <Layout>
                <ProfilePage />
              </Layout>
            } 
          />
          
          <Route 
            path={ROUTES.PROFILE_ME} 
            element={
              <ProtectedRoute>
                <Layout>
                  <ProfilePage />
                </Layout>
              </ProtectedRoute>
            } 
          />
          
          {/* Add item */}
          <Route 
            path={ROUTES.ADD_ITEM} 
            element={
              <ProtectedRoute>
                <Layout>
                  <AddItemPage />
                </Layout>
              </ProtectedRoute>
            } 
          />
          
          {/* Messages */}
          <Route 
            path={ROUTES.MESSAGES} 
            element={
              <ProtectedRoute>
                <Layout>
                  <MessagesPage />
                </Layout>
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path={ROUTES.MESSAGES_DETAIL} 
            element={
              <ProtectedRoute>
                <Layout>
                  <MessagesPage />
                </Layout>
              </ProtectedRoute>
            } 
          />
          
          {/* Exchanges */}
          <Route 
            path={ROUTES.EXCHANGES} 
            element={
              <ProtectedRoute>
                <Layout>
                  <ExchangesPage />
                </Layout>
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path={ROUTES.EXCHANGE_DETAIL} 
            element={
              <ProtectedRoute>
                <Layout>
                  <ExchangeDetailPage />
                </Layout>
              </ProtectedRoute>
            } 
          />

          {/* ========== FALLBACK ========== */}
          
          {/* 404 Not Found */}
          <Route 
            path={ROUTES.NOT_FOUND} 
            element={<NotFoundPage />} 
          />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}
