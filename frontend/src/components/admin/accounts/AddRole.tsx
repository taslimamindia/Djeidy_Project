import React, { useState } from 'react';
import Modal from '../../modals/Modal';
import { createRole } from '../../../services/admin/accountmanager';
import { toast } from 'react-hot-toast';
import {
    Shield,
    Description,
    AddCircle
} from '@mui/icons-material';

export interface AddRoleModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const AddRoleModal: React.FC<AddRoleModalProps> = ({ isOpen, onClose, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        description: ''
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name) {
            toast.error('Le nom du rôle est obligatoire');
            return;
        }

        setLoading(true);
        try {
            await createRole(formData);
            setFormData({
                name: '',
                description: ''
            });
            onClose();
            onSuccess();
            toast.success('Rôle créé avec succès');
        } catch (error) {
            toast.error('Erreur lors de la création du rôle');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Ajouter un nouveau rôle"
            size="md"
        >
            <form onSubmit={handleSubmit}>
                <div className="mb-4">
                    <h6 className="text-uppercase text-muted fw-bold mb-3">
                        <Shield fontSize="small" className="me-2" />
                        Détails du rôle
                    </h6>
                    <div className="mb-3">
                        <label htmlFor="name" className="form-label">Nom du rôle <span className="text-danger">*</span></label>
                        <input
                            type="text"
                            className="form-control"
                            id="name"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="ex: MANAGER, EDITOR..."
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label htmlFor="description" className="form-label">
                            <Description fontSize="small" className="me-2" />
                            Description
                        </label>
                        <textarea
                            className="form-control"
                            id="description"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Description des permissions du rôle..."
                            rows={3}
                        />
                    </div>
                </div>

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
                                <AddCircle className="me-2" style={{ fontSize: 18 }} />
                                Créer le rôle
                            </>
                        )}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default AddRoleModal;
