import './Header.css'
import { useEffect, useState } from 'react'
import type { CurrentUser } from '../../services/auth'
import { NavLink, useNavigate } from 'react-router-dom'
import logo from '../../assets/logo.svg'
import { getCurrentUser, logout } from '../../services/auth'
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import toast from 'react-hot-toast';
import LogoutIcon from '@mui/icons-material/Logout';
import LoginIcon from '@mui/icons-material/Login';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import SettingsIcon from '@mui/icons-material/Settings';
import HomeIcon from '@mui/icons-material/Home';
import StorefrontIcon from '@mui/icons-material/Storefront';


const capitalize = (s?: string) => {
    if (!s) return ''
    return s
        .split(' ')
        .map(part => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ''))
        .join(' ')
}

const initialUserName = (words: string[]) => {
    return words
        .flatMap(w => (w || '').split(/\s+/))
        .map(s => s.trim())
        .filter(s => s.length > 0)
        .map(s => s.charAt(0).toUpperCase())
        .join('')
}

function Header() {
    const [user, setUser] = useState<CurrentUser | null>(null)
    const [loading, setLoading] = useState(true)
    const navigate = useNavigate()

    useEffect(() => {
        let active = true

        const refreshUser = async () => {
            setLoading(true)
            const u = await getCurrentUser()
            if (!active) return
            console.log("Current user:", u)
            setUser(u)
            setLoading(false)
        }

        refreshUser()

        const handler = () => {
            refreshUser()
        }

        window.addEventListener('auth-changed', handler)
        return () => {
            active = false
            window.removeEventListener('auth-changed', handler)
        }
    }, [])

    const handleLogout = () => {
        toast((t) => (
            <div className="d-flex flex-column gap-2">
                <span className="fw-medium">Voulez-vous vous déconnecter ?</span>
                <div className="d-flex justify-content-end gap-2 mt-1">
                    <button
                        className="btn btn-sm btn-light border"
                        onClick={() => toast.dismiss(t.id)}
                    >
                        Annuler
                    </button>
                    <button
                        className="btn btn-sm btn-danger"
                        onClick={async () => {
                            toast.dismiss(t.id);
                            await logout();
                            toast("Bye bye ! 👋", { icon: '👋' });
                            navigate('/login', { replace: true });
                        }}
                    >
                        Déconnexion
                    </button>
                </div>
            </div>
        ), {
            duration: 5000,
            position: 'top-center',
        });
    }

    return (
        <header className="app-header mb-3">
            <nav className="navbar navbar-expand-lg navbar-light bg-light shadow-sm">
                <div className="container-fluid">
                    <NavLink to="/" className="navbar-brand d-flex align-items-center">
                        <div className="header-logo-circle me-2">
                            <img src={logo} alt="Logo" />
                        </div>
                        <span className="fw-semibold">Djeidy</span>
                    </NavLink>

                    <button
                        className="navbar-toggler"
                        type="button"
                        data-bs-toggle="collapse"
                        data-bs-target="#mainNavbar"
                        aria-controls="mainNavbar"
                        aria-expanded="false"
                        aria-label="Toggle navigation"
                    >
                        <span className="navbar-toggler-icon" />
                    </button>

                    <div className="collapse navbar-collapse justify-content-end" id="mainNavbar">
                        <ul className="navbar-nav mb-2 mb-lg-0 me-4 gap-1">
                            {(user && !loading) && (
                                <>
                                    <li className="nav-item">
                                        <NavLink
                                            to="/"
                                            className={({ isActive }) =>
                                                `nav-link d-flex align-items-center gap-2 px-3 rounded-pill transition-all ${isActive ? 'bg-primary text-white shadow-sm' : 'text-secondary hover-bg-light'
                                                }`
                                            }
                                        >
                                            <HomeIcon fontSize="small" />
                                            <span className="fw-medium">Accueil</span>
                                        </NavLink>
                                    </li>
                                    <li className="nav-item">
                                        <NavLink
                                            to="/products"
                                            className={({ isActive }) =>
                                                `nav-link d-flex align-items-center gap-2 px-3 rounded-pill transition-all ${isActive ? 'bg-primary text-white shadow-sm' : 'text-secondary hover-bg-light'
                                                }`
                                            }
                                        >
                                            <StorefrontIcon fontSize="small" />
                                            <span className="fw-medium">Produits</span>
                                        </NavLink>
                                    </li>
                                </>
                            )}
                        </ul>

                        <div className="d-flex align-items-center gap-3">
                            {user && !loading && (
                                <>
                                    <div className="dropdown">
                                        <button
                                            className="btn btn-link link-dark text-decoration-none dropdown-toggle d-flex align-items-center gap-2 p-0"
                                            type="button"
                                            id="userDropdown"
                                            data-bs-toggle="dropdown"
                                            aria-expanded="false"
                                        >
                                            <AccountCircleIcon fontSize="large" color="primary" />
                                            <span className="fw-semibold d-none d-sm-inline">{initialUserName([user.firstname, user.lastname])}</span>
                                        </button>
                                        <ul className="dropdown-menu dropdown-menu-end shadow border-0 rounded-3 mt-2" aria-labelledby="userDropdown" style={{ minWidth: '240px' }}>
                                            <li className="px-3 py-3 border-bottom bg-light rounded-top-3">
                                                <div className="d-flex align-items-center gap-2">
                                                    <div className="bg-primary bg-opacity-10 p-2 rounded-circle">
                                                        <AccountCircleIcon color="primary" />
                                                    </div>
                                                    <div className="overflow-hidden">
                                                        <div className="fw-bold text-dark text-truncate">
                                                            {capitalize(user.firstname)} {capitalize(user.lastname)}
                                                        </div>
                                                        <div className="text-muted small text-truncate">{user.email}</div>
                                                    </div>
                                                </div>
                                            </li>
                                            <li className="mt-1">
                                                <NavLink className="dropdown-item py-2 d-flex align-items-center gap-2" to="/profile">
                                                    <PersonOutlineIcon fontSize="small" color="action" />
                                                    <span>Voir le profil</span>
                                                </NavLink>
                                            </li>
                                            <li>
                                                <NavLink className="dropdown-item py-2 d-flex align-items-center gap-2" to="/edit-profile">
                                                    <SettingsIcon fontSize="small" color="action" />
                                                    <span>Modifier le profil</span>
                                                </NavLink>
                                            </li>
                                            {user.is_superuser && (
                                                <li className="mt-1 border-top pt-1">
                                                    <NavLink className="dropdown-item py-2 d-flex align-items-center gap-2 text-primary" to="/admin/accounts">
                                                        <SettingsIcon fontSize="small" />
                                                        <span className="fw-bold">Administration</span>
                                                    </NavLink>
                                                </li>
                                            )}
                                        </ul>
                                    </div>
                                    <button
                                        type="button"
                                        className="btn btn-outline-danger d-flex align-items-center justify-content-center p-2 rounded-circle shadow-sm"
                                        onClick={handleLogout}
                                        title="Déconnexion"
                                    >
                                        <LogoutIcon fontSize="small" />
                                    </button>
                                </>
                            )}
                            {!user && !loading && (
                                <NavLink
                                    to="/login"
                                    className="btn btn-primary d-flex align-items-center gap-2 px-3 rounded-pill shadow-sm"
                                    title="Se connecter"
                                >
                                    <LoginIcon fontSize="small" />
                                    <span className="d-none d-sm-inline">Connexion</span>
                                </NavLink>
                            )}
                        </div>
                    </div>
                </div>
            </nav>
        </header>
    )
}

export default Header
