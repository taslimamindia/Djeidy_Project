
import React, { useEffect, useState } from 'react';
import Modal from '../../modals/Modal';
import { updateUser } from '../../../services/admin/accountmanager';
import type { User, Role, NewUserData } from '../../../services/admin/accountmanager';
import { toast } from 'react-hot-toast';
import { Tooltip } from '@mui/material';
import {
	VerifiedUser,
	Shield,
	AddCircle,
	Info
} from '@mui/icons-material';

export interface UpdateUserModalProps {
	isOpen: boolean;
	onClose: () => void;
	onSuccess: () => void;
	user: User | null;
	roles: Role[];
}

const UpdateUserModal: React.FC<UpdateUserModalProps> = ({ isOpen, onClose, onSuccess, user, roles }) => {
	const [loading, setLoading] = useState(false);
	const [formData, setFormData] = useState<Partial<NewUserData>>({
		email: '',
		username: '',
		password: '',
		firstname: '',
		lastname: '',
		is_active: true,
		is_superuser: false,
		is_first_login: false,
		role_ids: []
	});

	useEffect(() => {
		if (user && isOpen) {
			setFormData({
				email: user.email || '',
				username: user.username || '',
				firstname: user.firstname || '',
				lastname: user.lastname || '',
				is_active: typeof user.is_active === 'boolean' ? user.is_active : true,
				is_superuser: typeof user.is_superuser === 'boolean' ? user.is_superuser : false,
				is_first_login: 'is_first_login' in user && typeof (user as any).is_first_login === 'boolean' ? (user as any).is_first_login : false,
						role_ids: user.roles ? user.roles.map((r: Role) => r.id) : []
			});
		}
	}, [user, isOpen]);

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const { name, value, type, checked } = e.target;
		setFormData((prev: Partial<NewUserData>) => ({
			...prev,
			[name]: type === 'checkbox' ? checked : value
		}));
	};

	const handleRoleToggle = (roleId: number) => {
		setFormData((prev: Partial<NewUserData>) => ({
			...prev,
			role_ids: prev.role_ids?.includes(roleId)
				? prev.role_ids!.filter((id: number) => id !== roleId)
				: [...(prev.role_ids || []), roleId]
		}));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!user) {
			toast.error('Utilisateur introuvable');
			return;
		}

		if (!formData.email || !formData.username || !formData.firstname || !formData.lastname) {
			toast.error('Tous les champs obligatoires doivent être remplis');
			return;
		}

		setLoading(true);
		try {
			const payload: any = {
				email: formData.email,
				username: formData.username,
				firstname: formData.firstname,
				lastname: formData.lastname,
				is_active: formData.is_active,
				is_superuser: formData.is_superuser,
				is_first_login: formData.is_first_login,
				role_ids: formData.role_ids || []
			};

			// only send password if provided
			if (formData.password) payload.password = formData.password;
			await updateUser(user.id, payload);
			onClose();
			onSuccess();
			toast.success('Utilisateur mis à jour avec succès');
		} catch (error) {
			toast.error('Erreur lors de la mise à jour de l\'utilisateur');
		} finally {
			setLoading(false);
		}
	};

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			title="Modifier l'utilisateur"
			size="lg"
		>
			<form onSubmit={handleSubmit}>
				<div className="mb-4">
					<h6 className="text-uppercase text-muted fw-bold mb-3">
						<VerifiedUser fontSize="small" className="me-2" />
						Informations personnelles
					</h6>
					<div className="row">
						<div className="col-md-6 mb-3">
							<label htmlFor="firstname" className="form-label">Prénom <span className="text-danger">*</span></label>
							<input
								type="text"
								className="form-control"
								id="firstname"
								name="firstname"
								value={formData.firstname || ''}
								onChange={handleChange}
								placeholder="Jean"
								required
							/>
						</div>

						<div className="col-md-6 mb-3">
							<label htmlFor="lastname" className="form-label">Nom <span className="text-danger">*</span></label>
							<input
								type="text"
								className="form-control"
								id="lastname"
								name="lastname"
								value={formData.lastname || ''}
								onChange={handleChange}
								placeholder="Dupont"
								required
							/>
						</div>
					</div>
				</div>

				<div className="mb-4">
					<h6 className="text-uppercase text-muted fw-bold mb-3">
						<Shield fontSize="small" className="me-2" />
						Identifiants
					</h6>
					<div className='row'>
						<div className="col-md-6 mb-3">
							<label htmlFor="username" className="form-label">Nom d'utilisateur <span className="text-danger">*</span></label>
							<input
								type="text"
								className="form-control"
								id="username"
								name="username"
								value={formData.username || ''}
								onChange={handleChange}
								placeholder="jean.dupont"
								required
							/>
						</div>

						<div className="col-md-6 mb-3">
							<label htmlFor="email" className="form-label">Email <span className="text-danger">*</span></label>
							<input
								type="email"
								className="form-control"
								id="email"
								name="email"
								value={formData.email || ''}
								onChange={handleChange}
								placeholder="jean.dupont@example.com"
								required
							/>
						</div>
					</div>
				</div>

				<div className="mb-3">
					<h6 className="text-uppercase text-muted fw-bold mb-3">Statut</h6>
					<div className="d-flex gap-3 flex-wrap">
						<div className="form-check">
							<input className="form-check-input" type="checkbox" id="is_active" name="is_active" checked={!!formData.is_active} onChange={handleChange} />
							<label className="form-check-label" htmlFor="is_active">Actif</label>
						</div>

						<div className="form-check">
							<input className="form-check-input" type="checkbox" id="is_superuser" name="is_superuser" checked={!!formData.is_superuser} onChange={handleChange} />
							<label className="form-check-label" htmlFor="is_superuser">Administrateur</label>
						</div>

						<div className="form-check">
							<input className="form-check-input" type="checkbox" id="is_first_login" name="is_first_login" checked={!!formData.is_first_login} onChange={handleChange} />
							<label className="form-check-label" htmlFor="is_first_login">Obliger le changement de mot de passe</label>
						</div>
					</div>
				</div>

				{roles && roles.length > 0 && (
					<div className="mb-4">
						<h6 className="text-uppercase text-muted fw-bold mb-3">Rôles</h6>
						<div className="d-flex gap-3 flex-wrap">
							{roles.map(r => (
								<div className="form-check" key={r.id}>
									<input
										className="form-check-input"
										type="checkbox"
										id={`role-${r.id}`}
										checked={(formData.role_ids || []).includes(r.id)}
										onChange={() => handleRoleToggle(r.id)}
									/>
									<label className="form-check-label d-flex align-items-center" htmlFor={`role-${r.id}`}>
										<span className="badge bg-info text-dark me-2">{r.name}</span>
										{r.description && (
											<Tooltip title={r.description} arrow placement="top">
												<Info 
													fontSize="small" 
													className="text-muted" 
													style={{ cursor: 'help', fontSize: '1rem' }} 
												/>
											</Tooltip>
										)}
									</label>
								</div>
							))}
						</div>
					</div>
				)}

				<div className="modal-footer d-flex gap-2 mt-3">
					<button
						type="button"
						className="btn btn-secondary"
						onClick={onClose}
						disabled={loading}
					>
						Annuler
					</button>
					<button
						type="submit"
						className="btn btn-primary"
						disabled={loading}
					>
						{loading ? (
							<>
								<span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
								Mise à jour...
							</>
						) : (
							<>
								<AddCircle className="me-2" style={{ fontSize: 18 }} />
								Mettre à jour l'utilisateur
							</>
						)}
					</button>
				</div>
			</form>
		</Modal>
	);
};

export default UpdateUserModal;

