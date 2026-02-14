import React, { useState } from 'react';
import Modal from '../../modals/Modal';
import { createUser, type Role, type NewUserData } from '../../../services/admin/accountmanager';
import { toast } from 'react-hot-toast';
import { Tooltip } from '@mui/material';
import {
    CheckCircle,
    Shield,
    VerifiedUser,
    PersonAdd,
    Info
} from '@mui/icons-material';

export interface AddUserModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    roles: Role[];
}

const AddUserModal: React.FC<AddUserModalProps> = ({ isOpen, onClose, onSuccess, roles }) => {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState<NewUserData>({
        email: '',
        username: '',
        password: '0000',
        firstname: '',
        lastname: '',
        is_active: true,
        is_superuser: false,
        is_first_login: true,
        role_ids: []
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleRoleToggle = (roleId: number) => {
        setFormData(prev => ({
            ...prev,
            role_ids: prev.role_ids?.includes(roleId)
                ? prev.role_ids.filter(id => id !== roleId)
                : [...(prev.role_ids || []), roleId]
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.email || !formData.username || !formData.firstname || !formData.lastname) {
            toast.error('Tous les champs obligatoires doivent être remplis');
            return;
        }

        setLoading(true);
        try {
            await createUser(formData);
            setFormData({
                email: '',
                username: '',
                password: '0000',
                firstname: '',
                lastname: '',
                is_active: true,
                is_superuser: false,
                is_first_login: true,
                role_ids: []
            });
            onClose();
            onSuccess();
            toast.success('Utilisateur créé avec succès');
        } catch (error) {
            toast.error('Erreur lors de la création de l\'utilisateur');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Ajouter un nouvel utilisateur"
            size="lg"
        >
            <form onSubmit={handleSubmit}>
                {/* Informations personnelles */}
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
                                value={formData.firstname}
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
                                value={formData.lastname}
                                onChange={handleChange}
                                placeholder="Dupont"
                                required
                            />
                        </div>
                    </div>
                </div>

                {/* Identifiants */}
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
                                value={formData.username}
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
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="jean.dupont@example.com"
                                required
                            />
                        </div>
                    </div>
                </div>

                {/* Statut */}
                <div className="mb-3">
                    <h6 className="text-uppercase text-muted fw-bold mb-3">Statut</h6>
                    <div className="d-flex gap-3 flex-wrap">
                        <div className="form-check form-switch">
                            <input
                                className="form-check-input"
                                type="checkbox"
                                id="is_active"
                                name="is_active"
                                checked={formData.is_active || false}
                                onChange={handleChange}
                            />
                            <label className="form-check-label" htmlFor="is_active">
                                <CheckCircle fontSize="small" className="me-2" style={{ color: '#198754' }} />
                                Utilisateur actif
                            </label>
                        </div>

                        <div className="form-check form-switch">
                            <input
                                className="form-check-input"
                                type="checkbox"
                                id="is_superuser"
                                name="is_superuser"
                                checked={formData.is_superuser || false}
                                onChange={handleChange}
                            />
                            <label className="form-check-label" htmlFor="is_superuser">
                                <Shield fontSize="small" className="me-2" style={{ color: '#0d6efd' }} />
                                Administrateur
                            </label>
                        </div>

                        <div className="form-check form-switch">
                            <input
                                className="form-check-input"
                                type="checkbox"
                                id="is_first_login"
                                name="is_first_login"
                                checked={formData.is_first_login || false}
                                onChange={handleChange}
                            />
                            <label className="form-check-label" htmlFor="is_first_login">
                                <PersonAdd fontSize="small" className="me-2" style={{ color: '#fd7e14' }} />
                                Premier login
                            </label>
                        </div>
                    </div>
                </div>

                {/* Rôles */}
                {roles && roles.length > 0 && (
                    <div className="mb-4">
                        <h6 className="text-uppercase text-muted fw-bold mb-3">Rôles</h6>
                        <div className="d-flex gap-3 flex-wrap">
                            {roles.map(role => (
                                <div className="form-check" key={role.id}>
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        id={`role-${role.id}`}
                                        checked={formData.role_ids?.includes(role.id) || false}
                                        onChange={() => handleRoleToggle(role.id)}
                                    />
                                    <label className="form-check-label d-flex align-items-center" htmlFor={`role-${role.id}`}>
                                        <span className="badge bg-info text-dark me-2">{role.name}</span>
                                        {role.description && (
                                            <Tooltip title={role.description} arrow placement="top">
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
                                Création...
                            </>
                        ) : (
                            <>
                                <PersonAdd className="me-2" style={{ fontSize: 18 }} />
                                Créer l'utilisateur
                            </>
                        )}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default AddUserModal;

