import './ChangePassword.css'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { updateMe, logout, firstLoginResetByIdentifier } from '../../services/auth'

type ChangePasswordMode = 'inline-first-login' | 'modal-first-login' | 'page-first-login'

interface ChangePasswordProps {
	mode: ChangePasswordMode
	open?: boolean
	onClose?: () => void
	onIdentifierUsed?: (identifier: string) => void
}

function ChangePassword({ mode, open = true, onClose, onIdentifierUsed }: ChangePasswordProps) {
	const navigate = useNavigate()
	const location = useLocation()
	const isModal = mode === 'modal-first-login'
	const isPage = mode === 'page-first-login'
	const initialIdentifier =
		isPage && typeof (location.state as any)?.identifier === 'string'
			? (location.state as any).identifier
			: ''
	const [identifier, setIdentifier] = useState(initialIdentifier)
	const [newPassword, setNewPassword] = useState('')
	const [confirmPassword, setConfirmPassword] = useState('')
	const [submitting, setSubmitting] = useState(false)

	if (isModal && !open) {
		return null
	}

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault()

		if ((isModal || isPage) && !identifier) {
			toast.error("Veuillez renseigner votre email ou nom d'utilisateur.")
			return
		}

		if (!newPassword || !confirmPassword) {
			toast.error('Veuillez saisir et confirmer votre nouveau mot de passe.')
			return
		}

		// enforce length between 4 and 16 chars
		const minLen = 4
		const maxLen = 16
		if (newPassword.length < minLen || newPassword.length > maxLen) {
			toast.error(`Le mot de passe doit contenir entre ${minLen} et ${maxLen} caractères.`)
			return
		}
		if (confirmPassword.length < minLen || confirmPassword.length > maxLen) {
			toast.error(`Le mot de passe doit contenir entre ${minLen} et ${maxLen} caractères.`)
			return
		}

		if (newPassword !== confirmPassword) {
			toast.error('Les mots de passe ne correspondent pas.')
			return
		}

		setSubmitting(true)
		try {
			if (isModal || isPage) {
				await firstLoginResetByIdentifier(identifier, newPassword)
				if (onIdentifierUsed) {
					onIdentifierUsed(identifier)
				}
				toast.success('Votre mot de passe a été défini. Vous pouvez maintenant vous connecter.')
				setIdentifier('')
				navigate('/login', { replace: true })
			} else {
				await updateMe({ password: newPassword, is_first_login: false })
				await logout()
				toast.success('Votre mot de passe a été mis à jour. Veuillez vous reconnecter avec votre nouveau mot de passe.')
				navigate('/login', { replace: true })
			}

			setNewPassword('')
			setConfirmPassword('')
			if (onClose) {
				onClose()
			}
		} catch (error) {
			console.error(error)
			toast.error(
				isModal
					? 'Erreur lors de la mise à jour du mot de passe pour la première connexion.'
					: 'Erreur lors de la mise à jour du mot de passe.',
			)
		} finally {
			setSubmitting(false)
		}
	}

	if (isModal) {
		return (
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
							onClick={onClose}
						>
							&times;
						</button>
					</div>
					<div className="card-body">
						<p className="small text-muted mb-3">
							Indiquez votre email ou nom d'utilisateur, puis choisissez votre nouveau mot de passe pour finaliser votre première connexion.
						</p>
						<form onSubmit={handleSubmit}>
							<div className="mb-3">
								<label className="form-label fw-semibold small">Email ou nom d'utilisateur</label>
								<input
									type="text"
									className="form-control"
									value={identifier}
									onChange={e => setIdentifier(e.target.value)}
									required
								/>
							</div>
							<div className="mb-3">
								<label className="form-label fw-semibold small">Nouveau mot de passe</label>
								<input
									type="password"
									minLength={4}
									maxLength={16}
									className="form-control"
									value={newPassword}
									onChange={e => setNewPassword(e.target.value)}
									required
								/>
							</div>
							<div className="mb-3">
								<label className="form-label fw-semibold small">Confirmer le nouveau mot de passe</label>
								<input
									type="password"
									minLength={4}
									maxLength={16}
									className="form-control"
									value={confirmPassword}
									onChange={e => setConfirmPassword(e.target.value)}
									required
								/>
							</div>
							<div className="d-flex justify-content-end gap-2 mt-3">
								<button
									type="button"
									className="btn btn-light"
									onClick={onClose}
								>
									Annuler
								</button>
								<button
									type="submit"
									className="btn btn-primary"
									disabled={submitting}
								>
									{submitting ? (
										<>
											<span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
											&nbsp;Validation...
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
		)
	}

	// Mode inline ou page: utilisé pour le changement de mot de passe en première connexion
	return (
		<div className={isPage ? 'container d-flex justify-content-center align-items-center change-password-page' : 'mt-4 p-3 bg-light rounded-3 border'}>
			<div className={isPage ? 'card shadow border-0 p-4 rounded-4 w-100' : ''} style={isPage ? { maxWidth: '480px' } : undefined}>
				<h2 className="h6 fw-bold mb-2">Première connexion - changement de mot de passe</h2>
				<p className="small text-muted mb-3">
					Pour des raisons de sécurité, vous devez définir un nouveau mot de passe avant d'accéder à l'application.
				</p>
				<form onSubmit={handleSubmit}>
					<div className="mb-3">
						<label htmlFor="new-password" className="form-label fw-semibold small">
							Nouveau mot de passe
						</label>
						<input
							id="new-password"
							className="form-control bg-white"
							type="password"
							minLength={4}
							maxLength={16}
							value={newPassword}
							onChange={e => setNewPassword(e.target.value)}
							required
						/>
					</div>
					<div className="mb-3">
						<label htmlFor="confirm-password" className="form-label fw-semibold small">
							Confirmer le nouveau mot de passe
						</label>
						<input
							id="confirm-password"
							className="form-control bg-white"
							type="password"
							minLength={4}
							maxLength={16}
							value={confirmPassword}
							onChange={e => setConfirmPassword(e.target.value)}
							required
						/>
					</div>
					<button
						type="submit"
						className="btn btn-success w-100 py-2 fw-semibold shadow-sm rounded-3"
						disabled={submitting}
					>
						{submitting ? (
							<>
								<span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
								Mise à jour du mot de passe...
							</>
						) : (
							<>Valider mon nouveau mot de passe</>
						)}
					</button>
				</form>
			</div>
		</div>
	)
}

export default ChangePassword

