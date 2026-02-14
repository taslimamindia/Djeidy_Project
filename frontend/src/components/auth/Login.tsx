import './Login.css'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { login, consumeRedirectPath, checkFirstLoginByIdentifier } from '../../services/auth'
import toast from 'react-hot-toast'
import PersonOutlineIcon from '@mui/icons-material/PersonOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import LoginIcon from '@mui/icons-material/Login'
import ChangePassword from './ChangePassword'

const capitalize = (s?: string) => {
	if (!s) return ''
	return s
		.split(' ')
		.map(part => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ''))
		.join(' ')
}

function Login() {
	const navigate = useNavigate()
	const [username, setUsername] = useState('')
	const [password, setPassword] = useState('')
	const [loading, setLoading] = useState(false)
	const [mustChangePassword, setMustChangePassword] = useState(false)
	const [firstLoginModalOpen, setFirstLoginModalOpen] = useState(false)
	const [firstLoginIdentifier, setFirstLoginIdentifier] = useState('')
	const [firstLoginChecking, setFirstLoginChecking] = useState(false)

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault()

		// enforce length between 4 and 16 chars
		const minLen = 4
		const maxLen = 16
		if (password.length < minLen || password.length > maxLen) {
			toast.error(`Le mot de passe doit contenir entre ${minLen} et ${maxLen} caractères.`)
			return
		}
		setLoading(true)
		try {
			const user = await login({ username, password })
			const defaultPath = '/'
			const redirectPath = consumeRedirectPath(defaultPath)

			// Interdit la connexion et le changement de mot de passe
			// pour un compte inactif.
			if (!user.is_active) {
				toast.error('Votre compte est désactivé. Veuillez contacter un administrateur.')
				setMustChangePassword(false)
				return
			}

			if (user.is_first_login) {
				toast.success(
					`Bienvenue, ${capitalize(user.firstname)} ${capitalize(
						user.lastname,
					)} ! Veuillez définir un nouveau mot de passe pour finaliser votre première connexion.`,
				)
				navigate('/changepassword', { replace: true, state: { identifier: username } })
				return
			}

			toast.success(`Bienvenue, ${capitalize(user.firstname)} ${capitalize(user.lastname)} !`)
			navigate(redirectPath, { replace: true })
		} catch (err) {
			console.error(err)
			toast.error('Identifiants invalides ou erreur de connexion.')
		} finally {
			setLoading(false)
		}
	}

	const handleFirstLoginCheck = async (e: FormEvent) => {
		e.preventDefault()
		if (!firstLoginIdentifier) {
			toast.error("Veuillez renseigner votre email ou nom d'utilisateur.")
			return
		}
		setFirstLoginChecking(true)
		try {
			await checkFirstLoginByIdentifier(firstLoginIdentifier)
			setFirstLoginModalOpen(false)
			setUsername(firstLoginIdentifier)
			toast.success('Compte trouvé, vous pouvez maintenant définir votre mot de passe.')
			navigate('/changepassword', { replace: true, state: { identifier: firstLoginIdentifier } })
		} catch (error) {
			console.error(error)
			toast.error("Impossible de valider cette première connexion. Vérifiez l'identifiant saisi.")
		} finally {
			setFirstLoginChecking(false)
		}
	}

	return (
		<div className="container d-flex justify-content-center align-items-center login-page">
			<div className="card shadow border-0 p-4 login-card rounded-4">
				<div className="text-center mb-4">
					<div className="bg-primary bg-opacity-10 rounded-circle d-inline-flex p-3 mb-2">
						<LockOutlinedIcon color="primary" fontSize="large" />
					</div>
					<h1 className="h4 fw-bold mb-1">Connexion</h1>
				</div>
				
				{!mustChangePassword && (
					<form onSubmit={handleSubmit}>
						<div className="mb-3">
						<label htmlFor="username" className="form-label fw-semibold small">
							Email ou Nom d'utilisateur
						</label>
						<div className="input-group">
							<span className="input-group-text bg-light border-end-0">
								<PersonOutlineIcon fontSize="small" color="action" />
							</span>
							<input
								id="username"
								className="form-control bg-light border-start-0 ps-0"
								type="text"
								placeholder="Votre email ou nom d'utilisateur"
								value={username}
								onChange={e => setUsername(e.target.value)}
								required
							/>
						</div>
						</div>
						<div className="mb-4">
						<label htmlFor="password" className="form-label fw-semibold small">
							Mot de passe
						</label>
						<div className="input-group">
							<span className="input-group-text bg-light border-end-0">
								<LockOutlinedIcon fontSize="small" color="action" />
							</span>
							<input
								id="password"
								className="form-control bg-light border-start-0 ps-0"
								type="password"
								placeholder="Votre mot de passe"
								minLength={4}
								maxLength={16}
								value={password}
								onChange={e => setPassword(e.target.value)}
								required
							/>
						</div>
						</div>
						<button
						type="submit"
						className="btn btn-primary w-100 py-2 fw-semibold shadow-sm d-flex align-items-center justify-content-center gap-2 rounded-3"
						disabled={loading}
					>
						{loading ? (
							<>
								<span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
								Connexion en cours...
							</>
						) : (
							<>
								<LoginIcon fontSize="small" />
								Se connecter
							</>
						)}
						</button>

						<div className="d-flex justify-content-between align-items-center mt-3 small">
							<button
								type="button"
								className="btn btn-link p-0 text-decoration-none"
								onClick={() => setFirstLoginModalOpen(true)}
							>
								Première connexion ?
							</button>
							{/* Placeholder pour un futur bouton "Mot de passe oublié" */}
						</div>
					</form>
				)}

				{mustChangePassword && (
					<ChangePassword mode="inline-first-login" />
				)}

				{firstLoginModalOpen && !mustChangePassword && (
					<div
						className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
						style={{ backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 1050 }}
					>
						<div className="card shadow border-0" style={{ maxWidth: '420px', width: '100%' }}>
							<div className="card-header bg-primary text-white py-2 d-flex justify-content-between align-items-center">
								<h2 className="h6 mb-0">Première connexion</h2>
								<button
									type="button"
									className="btn btn-sm btn-light"
									onClick={() => setFirstLoginModalOpen(false)}
								>
									&times;
								</button>
							</div>
							<div className="card-body">
								<p className="small text-muted mb-3">
									Indiquez votre email ou nom d'utilisateur pour vérifier que votre compte est en première connexion.
								</p>
								<form onSubmit={handleFirstLoginCheck}>
									<div className="mb-3">
										<label className="form-label fw-semibold small">Email ou nom d'utilisateur</label>
										<input
											type="text"
											className="form-control"
											value={firstLoginIdentifier}
											onChange={e => setFirstLoginIdentifier(e.target.value)}
											required
										/>
									</div>
									<div className="d-flex justify-content-end gap-2 mt-3">
										<button
											type="button"
											className="btn btn-light"
											onClick={() => setFirstLoginModalOpen(false)}
										>
											Annuler
										</button>
										<button
											type="submit"
											className="btn btn-primary"
											disabled={firstLoginChecking}
										>
											{firstLoginChecking ? (
												<>
													<span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
													&nbsp;Vérification...
												</>
											) : (
												<>Valider</>
											)}
										</button>
									</div>
								</form>
							</div>
						</div>
					</div>
				)}
			</div>
		</div>
	)
}

export default Login
