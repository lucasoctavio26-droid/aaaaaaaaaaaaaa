import { useEffect, useState } from 'react'
import './App.css'
import Navbar from './components/Navbar.jsx'
import Home from './pages/index.jsx'
import Login from './pages/Login.jsx'
import Plano from './pages/Plano.jsx'
import Questoes from './pages/Questoes.jsx'
import Sobre from './pages/Sobre.jsx'


const routes = {
  '/': Home,
  '/home': Home,
  '/Home': Home,
  '/login': Login,
  '/questoes': Questoes,
  '/plano': Plano,
  '/sobre': Sobre,
}

function getCurrentPath() {
  return window.location.pathname.replace(/\/$/, '') || '/'
}

function App() {
  const [path, setPath] = useState(getCurrentPath)
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(localStorage.getItem('jwtToken')),
  )
  const [isAuthChecked, setIsAuthChecked] = useState(false)
  const protectedPaths = ['/', '/home', '/plano', '/questoes']

  useEffect(() => {
    const handlePopState = () => setPath(getCurrentPath())
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  async function validateToken() {
    const token = localStorage.getItem('jwtToken')
    if (!token) return false

    try {
      const response = await fetch('/auth/validate', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      return response.ok
    } catch (error) {
      return false
    }
  }

  useEffect(() => {
    async function validarLogin() {
      const token = localStorage.getItem('jwtToken')

      if (!token) {
        setIsAuthenticated(false)
        setIsAuthChecked(true)
        return
      }

      const valid = await validateToken()
      if (!valid) {
        localStorage.removeItem('jwtToken')
        setIsAuthenticated(false)
        setIsAuthChecked(true)

        if (protectedPaths.includes(getCurrentPath().toLowerCase())) {
          window.history.replaceState({}, '', '/login')
          setPath('/login')
        }
        return
      }

      setIsAuthenticated(true)
      setIsAuthChecked(true)
    }

    validarLogin()
  }, [])

  useEffect(() => {
    if (!isAuthChecked) return

    if (!protectedPaths.includes(path.toLowerCase())) return

    async function checkProtectedPath() {
      const valid = await validateToken()
      if (!valid) {
        localStorage.removeItem('jwtToken')
        setIsAuthenticated(false)
        window.history.replaceState({}, '', '/login')
        setPath('/login')
      }
    }

    checkProtectedPath()
  }, [path, isAuthChecked])

  async function navigate(nextPath) {
    const normalizedPath = nextPath.toLowerCase()

    if (protectedPaths.includes(normalizedPath)) {
      const validToken = await validateToken()
      if (!validToken) {
        localStorage.removeItem('jwtToken')
        setIsAuthenticated(false)
        window.history.replaceState({}, '', '/login')
        setPath('/login')
        return
      }
    }

    window.history.pushState({}, '', nextPath)
    setPath(getCurrentPath())
  }

  function handleLogout() {
    localStorage.removeItem('jwtToken')
    setIsAuthenticated(false)
    navigate('/login')
  }

  if (!isAuthChecked) {
    return <div className="loading-screen">Carregando aplicação...</div>
  }

  const effectivePath =
    !isAuthenticated && protectedPaths.includes(path.toLowerCase())
      ? '/login'
      : path
  const Page = routes[effectivePath] || Home
  const isLoginPage = effectivePath.toLowerCase() === '/login'

  return (
    <div className="app-shell">
      {!isLoginPage && (
        <Navbar
          isAuthenticated={isAuthenticated}
          onNavigate={navigate}
          onLogout={handleLogout}
        />
      )}
      <Page
        isAuthenticated={isAuthenticated}
        onLogin={() => setIsAuthenticated(true)}
        onNavigate={navigate}
      />
    </div>
  )
}

export default App
