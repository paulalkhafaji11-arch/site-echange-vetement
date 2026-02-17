# 🎓 Guide Rapide - Architecture Frontend Refactorisée

**Pour:** Développeurs qui prennent le code (5 min pour comprendre)

---

## 📋 Vue d'ensemble

```
File Structure:
frontend/src/
├── main.jsx                           ← Entry point (RouterBrowserRouter + AuthProvider)
├── App.jsx                            ← Routes + layout logic
├── context/
│   └── AuthContext.jsx                ← Auth state management
├── components/
│   ├── ProtectedRoute.jsx             ← Wrapper pour routes privées
│   ├── ErrorBoundary.jsx              ← Error handling
│   ├── Layout.jsx                     ← Header + Footer global
│   └── ...autres components
├── pages/
│   ├── LoginPage.jsx                  ← Public
│   ├── SignupPage.jsx                 ← Public
│   ├── LandingPage.jsx                ← Public (home for non-auth users)
│   ├── NotFoundPage.jsx               ← Public (404)
│   ├── ItemsSearchPage.jsx            ← Public
│   ├── ItemDetailPage.jsx             ← Public
│   ├── ProfilePage.jsx                ← Peut être public (visit others) ou private (me)
│   ├── AddItemPage.jsx                ← PROTECTED
│   ├── MessagesPage.jsx               ← PROTECTED
│   ├── ExchangesPage.jsx              ← PROTECTED
│   └── ...autres pages
├── config/
│   └── routes.config.js               ← Route definitions (single source of truth)
└── ...autres dossiers
```

---

## 🔑 Concepts clés

### 1. AuthContext - Gestion centralisée authentification

```jsx
// Fournit globalement:
const {
  user,                // { _id, name, email, ... } ou null
  token,               // JWT string ou null
  isAuthenticated,     // boolean
  loading,             // boolean (en train de charger)
  login(email, pwd),   // async - connect
  signup(email, pwd, name), // async - register
  logout()             // sync - disconnect
} = useAuth()
```

**Où c'est défini:** `src/context/AuthContext.jsx`

**Comment l'utiliser:**
```jsx
import { useAuth } from '@/context/AuthContext'

export function MyComponent() {
  const { user, isAuthenticated, logout } = useAuth()
  
  if (!isAuthenticated) {
    return <p>Connectez-vous d'abord</p>
  }
  
  return <p>Bienvenue {user.name}</p>
}
```

### 2. ProtectedRoute - Wrapper pour routes privées

```jsx
<ProtectedRoute>
  <AddItemPage />
</ProtectedRoute>
```

**Comportement:**
- Si pas authentifié → Redirect vers `/auth/login`
- Si loading auth → Affiche spinner
- Si authentifié → Affiche page

**Code:**
```jsx
// src/components/ProtectedRoute.jsx
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  
  if (loading) return <LoadingPage />
  if (!isAuthenticated) return <Navigate to="/auth/login" />
  return children
}
```

### 3. ErrorBoundary - Attrape crashes React

```jsx
<ErrorBoundary>
  <App />
</ErrorBoundary>
```

**Comportement:**
- Erreur React → Affiche fallback UI
- Pas de crash app entière
- Bouton "Rafraîchir page"

**Code:** `src/components/ErrorBoundary.jsx`

### 4. Layout - Wrapper avec Header + Footer

```jsx
<Layout>
  <MyPage />
</Layout>
```

Ajoute automatiquement Header et Footer (évite duplication)

**Code:** `src/components/Layout.jsx`

### 5. Routes Config - Single source of truth

```jsx
import { ROUTES } from '@/config/routes.config'

// Utilisation:
<Link to={ROUTES.ITEMS} />
<Navigate to={ROUTES.LOGIN} />
<Route path={ROUTES.ADD_ITEM} />

// Définitions:
ROUTES = {
  HOME: '/',
  LOGIN: '/auth/login',
  ITEMS: '/items',
  ITEM_DETAIL: '/items/:id',
  ADD_ITEM: '/add-item',
  MESSAGES: '/messages',
  EXCHANGES: '/exchanges',
  ...
}
```

---

## 🛣️ Flow: Comment ça marche ensemble

### Flow 1: Utilisateur qui se connecte

```
1. Visiteur accede /
   ↓
2. App.jsx check useAuth()
   - isAuthenticated = false
   ↓
3. Affiche LandingPage (avec boutons "Login" et "Signup")
   ↓
4. User clique "Login" → redirect /auth/login
   ↓
5. LoginPage affiche form
   ↓
6. User remplit email/password et clique submit
   ↓
7. LoginPage appelle useAuth().login(email, pwd)
   ↓
8. AuthContext envoie POST /api/v1/auth/login
   ↓
9. Backend retourne { token, user }
   ↓
10. AuthContext sauvegarde:
    - token → localStorage
    - user → state
    ↓
11. LoginPage navigate vers /items
   ↓
12. App.jsx re-render, isAuthenticated = true
    → Affiche ItemsSearchPage
    ✅ Connecté!
```

### Flow 2: Utilisateur essaie accéder /add-item sans être connecté

```
1. User accede /add-item
   ↓
2. ProtectedRoute check useAuth()
   - isAuthenticated = false
   ↓
3. ProtectedRoute redirige automatiquement vers /auth/login
   ✅ Protected!
```

### Flow 3: Une page crash

```
1. Erreur dans componente
   ↓
2. ErrorBoundary catch l'erreur
   ↓
3. Affiche fallback UI: "Oups! Erreur. Bouton Rafraîchir"
   ✅ App continue fonctionner!
```

### Flow 4: User navigue vers page

```
1. User clique sur lien
   ↓
2. React.lazy() déclenché pour charger code split
   ↓
3. Suspense affiche <PageLoader> spinner
   ↓
4. Code charge (visible dans Network tab)
   ↓
5. Page rendue
   ✅ UX smooth!
```

---

## 💬 Patterns courants

### Comment check si utilisateur connecté

```jsx
import { useAuth } from '@/context/AuthContext'

function MyComponent() {
  const { isAuthenticated } = useAuth()
  
  return isAuthenticated ? <p>Connecté</p> : <p>Déconnecté</p>
}
```

### Comment faire une route protégée

```jsx
<Route path={ROUTES.ADD_ITEM} element={
  <ProtectedRoute>
    <Layout>
      <AddItemPage />
    </Layout>
  </ProtectedRoute>
} />
```

### Comment faire une route publique

```jsx
<Route path={ROUTES.LOGIN} element={
  <LoginPage />  // Pas de ProtectedRoute, pas de Layout
} />

// Ou avec Layout:
<Route path={ROUTES.ITEMS} element={
  <Layout>
    <ItemsSearchPage />
  </Layout>
} />
```

### Comment rediriger si déjà connecté

```jsx
<Route path={ROUTES.LOGIN} element={
  isAuthenticated ? (
    <Navigate to={ROUTES.ITEMS} replace />
  ) : (
    <LoginPage />
  )
} />
```

### Comment accéder user info

```jsx
const { user } = useAuth()

return (
  <div>
    <h1>{user.name}</h1>
    <p>{user.email}</p>
  </div>
)
```

### Comment login

```jsx
const { login } = useAuth()

const handleSubmit = async (e) => {
  try {
    await login(email, password)
    navigate('/items')
  } catch (err) {
    setError(err.message)
  }
}
```

### Comment logout

```jsx
const { logout } = useAuth()

const handleLogout = () => {
  logout()
  navigate(ROUTES.HOME)
}
```

---

## 📝 Fichiers où modifier quand...

| If you want to... | Modify this file |
|------------------|------------------|
| Ajouter une nouvelle route | `src/App.jsx` + `src/config/routes.config.js` |
| Modifier comportement login | `src/context/AuthContext.jsx` |
| Ajouter un ProtectedRoute | `src/App.jsx` + wrappez avec `<ProtectedRoute>` |
| Modifier Layout global | `src/components/Layout.jsx` |
| Ajouter page 404 custom | `src/pages/NotFoundPage.jsx` |
| Changer entry point | `src/main.jsx` |

---

## 🐛 Troubleshooting

### "useAuth is not available inside its Provider"

**Cause:** useAuth() appelé sans AuthProvider en parent  
**Solution:** Vérifier que AuthProvider wrap App in main.jsx

```jsx
// main.jsx
<AuthProvider>
  <App />  ← useAuth() marche ici
</AuthProvider>
```

### "Navigate is not defined"

**Cause:** Import manquant  
**Solution:** Ajouter à fichier:
```jsx
import { Navigate } from 'react-router-dom'
```

### "Page ne load pas, juste loader"

**Cause:** React.lazy() page pas créée ou erreur  
**Solution:** Ouvrir Console, voir erreur, checker fichier page existe

### "Token pas sauvegardé entre refresh"

**Cause:** AuthContext check localStorage au montage  
**Solution:** Vérifier que token sauvegardé dans localStorage après login

```jsx
// Dans AuthContext.jsx - au montage:
const storedToken = localStorage.getItem('auth_token')
if (storedToken) {
  setToken(storedToken)
}
```

---

## ✅ Checklist pour vous

- [ ] Comprendre AuthContext
- [ ] Comprendre ProtectedRoute
- [ ] Comprendre ErrorBoundary
- [ ] Comprendre Layout
- [ ] Vérifier routes.config.js
- [ ] Test: Accéder route protégée sans auth → redirect login
- [ ] Test: Login → redirect items
- [ ] Test: Logout → redirect home
- [ ] Test: Lazy load page → voir spinner
- [ ] Test: Erreur page → voir fallback UI

---

## 📚 Fichiers à lire

1. **[AUDIT_CORRECTIONS.md](./AUDIT_CORRECTIONS.md)** - Détails corrections
2. **[BEFORE_AFTER.md](./BEFORE_AFTER.md)** - Comparaison avant/après
3. **src/context/AuthContext.jsx** - Code Auth
4. **src/App.jsx** - Routes
5. **src/config/routes.config.js** - Route definitions

---

**Vous êtes prêt à développer!** 🚀

Posez des questions si quelquechose est flou.
