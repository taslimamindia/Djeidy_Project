import './App.css'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import Home from './components/shop/Home'
import AuthHome from './components/auth/AuthHome'
import Profil from './components/auth/Profil'
import EditProfil from './components/auth/EditProfil'
import AccountManager from './components/admin/accounts/AccountManager'
import Header from './components/header/Header'
import type { CurrentUser } from './services/auth'
import { getCurrentUser, rememberRedirectPath } from './services/auth'
import { Toaster } from 'react-hot-toast'

function RequireAuth({ children, adminOnly = false }: { children: ReactNode, adminOnly?: boolean }) {
    const location = useLocation()
    const [loading, setLoading] = useState(true)
    const [user, setUser] = useState<CurrentUser | null>(null)

    useEffect(() => {
        let active = true
        ;(async () => {
            const u = await getCurrentUser()
            if (!active) return
            if (!u) {
                rememberRedirectPath(location.pathname + location.search)
            }
            setUser(u)
            setLoading(false)
        })()
        return () => {
            active = false
        }
    }, [location.pathname, location.search])

    if (loading) {
        return <div className="text-center mt-5">Vérification de la session...</div>
    }

    if (!user) {
        return <Navigate to="/login" replace />
    }

    if (user.is_first_login) {
        return <Navigate to="/changepassword" replace />
    }

    if (adminOnly && !user.is_superuser) {
        return <Navigate to="/" replace />
    }

    return children
}

function App() {
    return (
        <BrowserRouter>
            <Toaster position="top-center" reverseOrder={false} />
            <Header />
            <main className="container-fluid px-0">
                <Routes>
                    <Route path="/login" element={<AuthHome />} />
                    <Route path="/changepassword" element={<AuthHome />} />
                    <Route path="/auth" element={<Navigate to="/login" replace />} />
                    
                    <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
                    <Route path="/profile" element={<RequireAuth><Profil /></RequireAuth>} />
                    <Route path="/edit-profile" element={<RequireAuth><EditProfil /></RequireAuth>} />
                    
                    <Route 
                        path="/admin/accounts" 
                        element={
                            <RequireAuth adminOnly={true}>
                                <AccountManager />
                            </RequireAuth>
                        } 
                    />
                </Routes>
            </main>
        </BrowserRouter>
    )
}

export default App
