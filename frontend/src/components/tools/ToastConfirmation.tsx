import { toast } from 'react-hot-toast';
import './ToastConfirmation.css';

export const confirmWithToast = (
    title: string,
    message: string,
    confirmLabel: string,
    onConfirm: () => Promise<void>
) => {
    toast((t) => (
        <div className="toast-confirmation d-flex flex-column" style={{ minWidth: 220 }}>
            <div className="mb-2">
                <strong>{title}</strong>
                <div className="small">{message}</div>
            </div>
            <div className="d-flex justify-content-end">
                <button
                    className="btn btn-sm btn-outline-secondary me-2"
                    onClick={() => toast.dismiss(t.id)}
                >
                    Annuler
                </button>
                <button
                    className="btn btn-sm btn-primary"
                    onClick={async () => {
                        try {
                            await onConfirm();
                        } catch (err) {
                            // onConfirm should handle its own errors
                        } finally {
                            toast.dismiss(t.id);
                        }
                    }}
                >
                    {confirmLabel}
                </button>
            </div>
        </div>
    ), { duration: Infinity });
};

export default confirmWithToast;
