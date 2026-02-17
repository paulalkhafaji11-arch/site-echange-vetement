/**
 * src/config/routes.config.js
 * Définition centralisée de toutes les routes
 * 
 * Avantage: Single source of truth
 * Permet de référencer avec ROUTES.HOME au lieu de '/items'
 */

export const ROUTES = {
  // Public
  HOME: '/',
  ITEMS: '/items',
  ITEM_DETAIL: '/items/:id',
  
  // Auth
  LOGIN: '/auth/login',
  SIGNUP: '/auth/signup',
  
  // Private / Protected
  PROFILE: '/profile/:userId',
  PROFILE_ME: '/profile/me',
  ADD_ITEM: '/add-item',
  MESSAGES: '/messages',
  MESSAGES_DETAIL: '/messages/:conversationId',
  EXCHANGES: '/exchanges',
  EXCHANGE_DETAIL: '/exchanges/:id',
  
  // Fallback
  NOT_FOUND: '*',
}

/**
 * Fonction helper pour générer URLs avec paramètres
 * 
 * Exemple:
 *   generateRoute(ROUTES.ITEM_DETAIL, { id: '123' })
 *   → '/items/123'
 */
export const generateRoute = (route, params = {}) => {
  let path = route
  Object.entries(params).forEach(([key, value]) => {
    path = path.replace(`:${key}`, value)
  })
  return path
}

/**
 * Routes publiques (accessibles sans authentification)
 */
export const PUBLIC_ROUTES = [
  ROUTES.HOME,
  ROUTES.LOGIN,
  ROUTES.SIGNUP,
  ROUTES.ITEMS,
  ROUTES.ITEM_DETAIL,
]

/**
 * Routes privées (nécessitent authentification)
 */
export const PROTECTED_ROUTES = [
  ROUTES.PROFILE_ME,
  ROUTES.ADD_ITEM,
  ROUTES.MESSAGES,
  ROUTES.MESSAGES_DETAIL,
  ROUTES.EXCHANGES,
  ROUTES.EXCHANGE_DETAIL,
]

/**
 * Redirection après login (où envoyer l'utilisateur)
 */
export const LOGIN_REDIRECT = ROUTES.ITEMS

/**
 * Redirection après logout
 */
export const LOGOUT_REDIRECT = ROUTES.HOME
