import React, { useEffect, useState } from 'react';
import { getCurrentUser } from '../../services/auth';
import type { CurrentUser } from '../../services/auth';
import { Person, Email, Badge, Shield, Edit } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import './Profil.css';

const Profil: React.FC = () => {
    const [user, setUser] = useState<CurrentUser | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const currentUser = await getCurrentUser();
                setUser(currentUser);
            } catch (error) {
                console.error('Error fetching user:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchUser();
    }, []);

    if (loading) return <div className="text-center mt-5"><div className="spinner-border" role="status"></div></div>;
    if (!user) return <div className="container mt-5 text-center"><h5>Veuillez vous connecter.</h5></div>;

    return (
        <div className="container mt-5 py-4">
            <div className="row justify-content-center">
                <div className="col-md-8 col-lg-6">
                    <div className="card shadow border-0 overflow-hidden">
                        <div className="bg-primary py-4 text-center text-white position-relative">
                            <div className="profile-avatar mb-3 bg-white text-primary rounded-circle shadow-sm mx-auto d-flex align-items-center justify-content-center">
                                <Person fontSize="large" />
                            </div>
                            <h3 className="mb-0">{user.firstname} {user.lastname}</h3>
                            <p className="opacity-75">@{user.username}</p>

                            <Link to="/edit-profile" className="btn btn-sm btn-light position-absolute top-0 end-0 m-3 shadow-sm rounded-circle p-2">
                                <Edit fontSize="small" />
                            </Link>
                        </div>

                        <div className="card-body p-4">
                            <div className="list-group list-group-flush">
                                <div className="list-group-item d-flex align-items-center py-3 border-0 px-0">
                                    <div className="icon-wrapper me-3 bg-light text-primary rounded p-2">
                                        <Email />
                                    </div>
                                    <div>
                                        <h6 className="mb-0 text-muted small">E-mail</h6>
                                        <p className="mb-0 fw-medium">{user.email}</p>
                                    </div>
                                </div>

                                <div className="list-group-item d-flex align-items-center py-3 border-0 px-0">
                                    <div className="icon-wrapper me-3 bg-light text-primary rounded p-2">
                                        <Badge />
                                    </div>
                                    <div>
                                        <h6 className="mb-0 text-muted small">Utilisateur</h6>
                                        <p className="mb-0 fw-medium">{user.username}</p>
                                    </div>
                                </div>

                                <div className="list-group-item d-flex align-items-center py-3 border-0 px-0">
                                    <div className="icon-wrapper me-3 bg-light text-primary rounded p-2">
                                        <Shield />
                                    </div>
                                    <div>
                                        <h6 className="mb-0 text-muted small">Rôles</h6>
                                        <div className="mt-1 d-flex gap-1 flex-wrap">
                                            {user.is_superuser && <span className="badge bg-warning text-dark">Administrateur</span>}
                                            {user.roles && user.roles.map(role => (
                                                <span key={role.id} className="badge bg-info text-dark">{role.name}</span>
                                            ))}
                                            {(!user.roles || user.roles.length === 0) && !user.is_superuser && <span className="badge bg-secondary">Utilisateur standard</span>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profil;
