import React, { useEffect } from 'react';
import { X } from 'lucide-react';

const AdminModal = ({
  isOpen,
  onClose,
  title,
  subtitle = '',
  icon = null,
  maxWidth = '680px',
  children,
  footer = null
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="admin-edit-modal-overlay" onClick={onClose}>
      <div
        className="admin-edit-modal-card"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="admin-edit-modal-header">
          <div className="admin-edit-modal-title-group">
            {icon && <div className="admin-edit-modal-icon">{icon}</div>}
            <div>
              <h3 className="admin-edit-modal-title">{title}</h3>
              {subtitle && <p className="admin-edit-modal-subtitle">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="admin-edit-modal-close"
            aria-label="Close modal"
            title="Close (Esc)"
          >
            <X size={18} />
          </button>
        </div>

        <div className="admin-edit-modal-body">{children}</div>

        {footer && <div className="admin-edit-modal-footer">{footer}</div>}
      </div>
    </div>
  );
};

export default AdminModal;
