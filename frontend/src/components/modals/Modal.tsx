import React, { type ReactNode } from 'react';
import { Close } from '@mui/icons-material';
import './Modal.css';

export interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    closeButton?: boolean;
}

const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    title,
    children,
    size = 'md',
    closeButton = true
}) => {
    if (!isOpen) return null;

    const sizeClasses = {
        sm: 'modal-sm',
        md: 'modal-md',
        lg: 'modal-lg',
        xl: 'modal-xl'
    };

    // Clicking on the overlay should not close the modal.

    const handleCloseClick = (e: React.MouseEvent) => {
        if (e.ctrlKey || (e as any).metaKey) {
            e.stopPropagation();
            return;
        }
        onClose();
    };

    return (
        <div className="modal-overlay">
            <div
                className={`modal-content ${sizeClasses[size]}`}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                    const key = (e.key || '').toLowerCase();
                    const isCtrl = e.ctrlKey || (e as any).metaKey;
                    if (isCtrl && (key === 'v' || key === 'c')) {
                        e.stopPropagation();
                    }
                }}
                onPaste={(e) => e.stopPropagation()}
                onCopy={(e) => e.stopPropagation()}
            >
                <div className="modal-header">
                    <h5 className="modal-title">{title}</h5>
                    {closeButton && (
                        <button
                            type="button"
                            className="modal-close"
                            onClick={handleCloseClick}
                            onKeyDown={(e) => {
                                const key = (e.key || '').toLowerCase();
                                const isCtrl = e.ctrlKey || (e as any).metaKey;
                                if (isCtrl && (key === 'v' || key === 'c')) {
                                    e.stopPropagation();
                                }
                            }}
                            aria-label="Close"
                        >
                            <Close />
                        </button>
                    )}
                </div>
                <div className="modal-body">
                    {children}
                </div>
            </div>
        </div>
    );
};

export default Modal;
