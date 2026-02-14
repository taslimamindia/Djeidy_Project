import React, { useEffect, useState } from 'react';
import {
    getAllUsers,
    getAllRoles,
    updateUser,
    deleteUser,
    assignRole,
    unassignRole,
    deleteRole,
    type UserFilter
} from '../../../services/admin/accountmanager';
import type { User, Role } from '../../../services/admin/accountmanager';
import { toast } from 'react-hot-toast';
import AddUser from './AddUser';
import AddRole from './AddRole';
import UpdateUser from './UpdateUser';
import UpdateRole from './UpdateRole';
import {
    Person,
    Shield,
    Delete,
    Edit,
    CheckCircle,
    Cancel,
    AddCircle,
    SupervisedUserCircle,
    Search
} from '@mui/icons-material';
import { VpnKey } from '@mui/icons-material';
import { confirmWithToast } from '../../tools/ToastConfirmation';
import './AccountManager.css';

const AccountManager: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [roles, setRoles] = useState<Role[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users');
    const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
    const [isAddRoleModalOpen, setIsAddRoleModalOpen] = useState(false);
    const [isUpdateUserModalOpen, setIsUpdateUserModalOpen] = useState(false);
    const [isUpdateRoleModalOpen, setIsUpdateRoleModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [selectedRole, setSelectedRole] = useState<Role | null>(null);
    const [filters, setFilters] = useState<UserFilter>({
        username: '',
        email: '',
        role_name: '',
    });

    useEffect(() => {
        fetchData();
    }, [filters]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const cleanFilters = Object.fromEntries(
                Object.entries(filters).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
            );
            const [usersData, rolesData] = await Promise.all([
                getAllUsers(cleanFilters),
                getAllRoles()
            ]);
            setUsers(usersData);
            setRoles(rolesData);
        } catch (error) {
            toast.error('Erreur lors du chargement des données');
        } finally {
            setLoading(false);
        }
    };

    const handleToggleActive = async (user: User) => {
        try {
            await updateUser(user.id, { is_active: !user.is_active });
            toast.success(`Utilisateur ${user.is_active ? 'désactivé' : 'activé'}`);
            fetchData();
        } catch (error) {
            toast.error('Erreur lors de la mise à jour');
        }
    };

    const handleToggleSuperuser = async (user: User) => {
        try {
            await updateUser(user.id, { is_superuser: !user.is_superuser });
            toast.success(`Rôles administrateur ${user.is_superuser ? 'retirés' : 'ajoutés'}`);
            fetchData();
        } catch (error) {
            toast.error('Erreur lors de la mise à jour');
        }
    };

    const handleToggleFirstLogin = async (user: User) => {
        try {
            await updateUser(user.id, { is_first_login: !user.is_first_login });
            toast.success(`Première connexion ${user.is_first_login ? 'désactivée' : 'activée'}`);
            fetchData();
        } catch (error) {
            toast.error('Erreur lors de la mise à jour');
        }
    };

    const handleDeleteUser = async (id: number) => {
        try {
            await deleteUser(id);
            toast.success('Utilisateur supprimé');
            fetchData();
        } catch (error) {
            toast.error('Erreur lors de la suppression');
        }
    };

    const handleDeleteRole = async (id: number) => {
        try {
            await deleteRole(id);
            toast.success('Rôle supprimé avec succès.');
            fetchData();
        } catch (error) {
            toast.error('Erreur lors de la suppression');
        }
    }

    

    const handleRoleToggle = async (user: User, role: Role) => {
        const hasRole = user.roles.some(r => r.id === role.id);
        try {
            if (hasRole) {
                await unassignRole(user.id, role.id);
                toast.success(`Rôle ${role.name} retiré`);
            } else {
                await assignRole(user.id, role.id);
                toast.success(`Rôle ${role.name} assigné`);
            }
            fetchData();
        } catch (error) {
            toast.error('Erreur lors de l\'assignation');
        }
    };

    const handleOpenUpdateUser = (user: User) => {
        setSelectedUser(user);
        setIsUpdateUserModalOpen(true);
    };

    const handleOpenUpdateRole = (role: Role) => {
        setSelectedRole(role);
        setIsUpdateRoleModalOpen(true);
    };

    if (loading) return <div className="text-center mt-5"><div className="spinner-border" role="status"></div></div>;

    return (
        <div className="container mt-4">
            <AddUser
                isOpen={isAddUserModalOpen}
                onClose={() => setIsAddUserModalOpen(false)}
                onSuccess={fetchData}
                roles={roles}
            />

            <AddRole
                isOpen={isAddRoleModalOpen}
                onClose={() => setIsAddRoleModalOpen(false)}
                onSuccess={fetchData}
            />

            <UpdateUser
                isOpen={isUpdateUserModalOpen}
                onClose={() => { setIsUpdateUserModalOpen(false); setSelectedUser(null); }}
                onSuccess={() => { setIsUpdateUserModalOpen(false); fetchData(); }}
                user={selectedUser}
                roles={roles}
            />

            <UpdateRole
                isOpen={isUpdateRoleModalOpen}
                onClose={() => { setIsUpdateRoleModalOpen(false); setSelectedRole(null); }}
                onSuccess={() => { setIsUpdateRoleModalOpen(false); fetchData(); }}
                role={selectedRole}
            />

            <div className="row mb-4 align-items-center">
                <div className="col">
                    <h2 className="display-6"><SupervisedUserCircle fontSize="large" className="me-2" /> Gestion des Comptes</h2>
                </div>
            </div>

            <ul className="nav nav-tabs mb-4">
                <li className="nav-item">
                    <button
                        className={`nav-link ${activeTab === 'users' ? 'active' : ''}`}
                        onClick={() => setActiveTab('users')}
                    >
                        <Person className="me-1" /> Utilisateurs
                    </button>
                </li>
                <li className="nav-item">
                    <button
                        className={`nav-link ${activeTab === 'roles' ? 'active' : ''}`}
                        onClick={() => setActiveTab('roles')}
                    >
                        <Shield className="me-1" /> Rôles
                    </button>
                </li>
            </ul>

            {activeTab === 'users' ? (
                <div className="card shadow-sm border-0">
                    <div className="card-header bg-white d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center">
                            <div className="input-group me-3">
                                <span className="input-group-text"><Search /></span>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Pseudo..."
                                    value={filters.username || ''}
                                    onChange={(e) => setFilters({ ...filters, username: e.target.value })}
                                />
                            </div>
                            <select
                                className="form-select me-3"
                                value={filters.role_name || ''}
                                onChange={(e) => setFilters({ ...filters, role_name: e.target.value })}
                            >
                                <option value="">Rôle (Tous)</option>
                                {roles.map(role => (
                                    <option key={role.id} value={role.name}>{role.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <button
                                className="btn btn-primary"
                                onClick={() => setIsAddUserModalOpen(true)}
                            >
                                <AddCircle className="me-2" /> Ajouter un compte
                            </button>
                        </div>
                    </div>
                    <div className="table-responsive p-3">
                        <table className="table table-hover align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th>Utilisateur</th>
                                    <th>Status</th>
                                    <th>Première connexion</th>
                                    <th>Roles</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(user => (
                                    <tr key={user.id}>
                                        <td>
                                            <div className="d-flex align-items-center">
                                                <div className="avatar me-3 bg-primary text-white rounded-circle d-flex align-items-center justify-content-center" style={{ width: 40, height: 40 }}>
                                                    {user.username.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="fw-bold">{user.firstname} {user.lastname}</div>
                                                    <div className="text-muted small">{user.email} (@{user.username})</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="d-flex flex-column gap-1">
                                                <span className={`badge ${user.is_active ? 'bg-success' : 'bg-danger'} cursor-pointer`} onClick={() => confirmWithToast(
                                                    'Changer le statut',
                                                    `Voulez-vous ${user.is_active ? 'désactiver' : 'activer'} l'utilisateur ${user.username} ?`,
                                                    user.is_active ? 'Désactiver' : 'Activer',
                                                    () => handleToggleActive(user)
                                                )}>
                                                    {user.is_active ? <CheckCircle fontSize="inherit" /> : <Cancel fontSize="inherit" />} {user.is_active ? 'Actif' : 'Inactif'}
                                                </span>
                                                {user.is_superuser && (
                                                    <span className="badge bg-info text-dark">
                                                        Admin
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td>
                                            <div className="d-flex flex-column gap-1">
                                                <span className={`badge ${user.is_first_login ? 'bg-warning text-dark' : 'bg-secondary text-white'} cursor-pointer`} onClick={() => confirmWithToast(
                                                    'Réinitialiser le mot de passe',
                                                    `${user.is_first_login ? 'Marquer comme déjà réinitialisé' : 'Marquer pour réinitialisation'} pour ${user.username} ?`,
                                                    user.is_first_login ? 'Marquer OK' : 'Marquer à réinitialiser',
                                                    () => handleToggleFirstLogin(user)
                                                )}>
                                                    {user.is_first_login ? <VpnKey fontSize="inherit" /> : <CheckCircle fontSize="inherit" />} {user.is_first_login ? 'À réinitialiser' : 'OK'}
                                                </span>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="d-flex flex-wrap gap-1">
                                                {roles.map(role => {
                                                    const hasRole = user.roles.some(r => r.id === role.id);
                                                    return (
                                                        <button
                                                            key={role.id}
                                                            className={`btn btn-sm ${hasRole ? 'btn-primary' : 'btn-outline-secondary'}`}
                                                            onClick={() => confirmWithToast(
                                                                `${hasRole ? 'Retirer le rôle' : 'Assigner le rôle'}`,
                                                                `${hasRole ? `Retirer` : `Assigner`} le rôle "${role.name}" pour ${user.username} ?`,
                                                                hasRole ? 'Retirer' : 'Assigner',
                                                                () => handleRoleToggle(user, role)
                                                            )}
                                                        >
                                                            {role.name}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </td>
                                        <td>
                                            <div className="btn-group">
                                                <button className="btn btn-sm btn-outline-primary me-1" title="Modifier" onClick={() => handleOpenUpdateUser(user)}>
                                                    <Edit fontSize="small" />
                                                </button>
                                                <button className={`btn btn-sm ${user.is_superuser ? 'btn-warning' : 'btn-outline-warning'}`} title="Toggle Admin" onClick={() => confirmWithToast(
                                                    `${user.is_superuser ? 'Retirer le rôle administrateur' : 'Donner le rôle administrateur'}`,
                                                    `${user.is_superuser ? 'Retirer' : 'Donner'} les droits administrateur à ${user.username} ?`,
                                                    user.is_superuser ? 'Retirer' : 'Donner',
                                                    () => handleToggleSuperuser(user)
                                                )}>
                                                    <Shield fontSize="small" />
                                                </button>
                                                <button className="btn btn-sm btn-outline-danger ms-1" title="Supprimer" onClick={() => confirmWithToast(
                                                    'Supprimer utilisateur',
                                                    `Voulez-vous supprimer l'utilisateur ${user.username} ?`,
                                                    'Supprimer',
                                                    () => handleDeleteUser(user.id)
                                                )}>
                                                    <Delete fontSize="small" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="card shadow-sm border-0">
                    <div className="card-header bg-white d-flex justify-content-between align-items-center">
                        <h5 className="mb-0">Liste des Rôles</h5>
                        <button className="btn btn-primary btn-sm" onClick={() => setIsAddRoleModalOpen(true)}>
                            <AddCircle className="me-1" /> Nouveau Rôle
                        </button>
                    </div>
                    <div className="table-responsive p-3">
                        <table className="table table-hover">
                            <thead>
                                <tr>
                                    <th>Nom</th>
                                    <th>Description</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {roles.map(role => (
                                    <tr key={role.id}>
                                        <td className="fw-bold">{role.name}</td>
                                        <td>{role.description || '-'}</td>
                                        <td>
                                            <button className="btn btn-sm btn-outline-primary me-2" onClick={() => handleOpenUpdateRole(role)}><Edit fontSize="small" /></button>
                                            <button className="btn btn-sm btn-outline-danger" onClick={() => confirmWithToast(
                                                'Supprimer rôle',
                                                `Voulez-vous supprimer le rôle ${role.name} ?`,
                                                'Supprimer',
                                                () => handleDeleteRole(role.id)
                                            )}><Delete fontSize="small" /></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AccountManager;
