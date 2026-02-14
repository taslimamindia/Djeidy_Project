import React, { useEffect, useState } from 'react';
import { getCurrentUser, updateMe } from '../../services/auth';
import { ArrowBack, Save } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Link } from 'react-router-dom';
import './EditProfil.css';

const EditProfil: React.FC = () => {
    const [formData, setFormData] = useState({
        firstname: '',
        lastname: '',
        username: '',
        email: ''
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const user = await getCurrentUser();
                if (user) {
                    setFormData({
                        firstname: user.firstname,
                        lastname: user.lastname,
                        username: user.username,
                        email: user.email
                    });
                }
            } catch (error) {
                toast.error('Erreur lors de la récupération du profil');
            } finally {
                setLoading(false);
            }
        };
        fetchUser();
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await updateMe(formData);
            toast.success('Profil mis à jour avec succès');
            navigate('/profile');
        } catch (error) {
            toast.error('Erreur lors de la mise à jour du profil');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="text-center mt-5"><div className="spinner-border" role="status"></div></div>;

    return (
        <div className="container mt-5 py-4">
            <div className="row justify-content-center">
                <div className="col-md-8 col-lg-6">
                    <div className="card shadow border-0 overflow-hidden">
                        <div className="card-header bg-white border-0 py-3 d-flex align-items-center">
                            <Link to="/profile" className="btn btn-outline-secondary btn-sm rounded-circle me-3 p-1">
                                <ArrowBack />
                            </Link>
                            <h4 className="mb-0">Modifier mon profil</h4>
                        </div>

                        <div className="card-body p-4 pt-0">
                            <form onSubmit={handleSubmit}>
                                <div className="row">
                                    <div className="col-md-6 mb-3">
                                        <label className="form-label small fw-bold text-muted">Prénom</label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="firstname"
                                            value={formData.firstname}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                    <div className="col-md-6 mb-3">
                                        <label className="form-label small fw-bold text-muted">Nom</label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="lastname"
                                            value={formData.lastname}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-bold text-muted">Nom d'utilisateur</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        name="username"
                                        value={formData.username}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="mb-4">
                                    <label className="form-label small fw-bold text-muted">E-mail</label>
                                    <input
                                        type="email"
                                        className="form-control"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="d-grid">
                                    <button type="submit" className="btn btn-primary py-2 fw-bold" disabled={saving}>
                                        {saving ? (
                                            <><span className="spinner-border spinner-border-sm me-2"></span> Enregistrement...</>
                                        ) : (
                                            <><Save className="me-2" /> Enregistrer les modifications</>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EditProfil;
