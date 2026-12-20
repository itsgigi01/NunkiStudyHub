import { createPortal } from "react-dom";
import { useDialog } from "../../../hooks/useDialog.js";
import "./Modal.scss";

export default function Modal({ open, title, onClose, children }) {
  const dialogRef = useDialog(onClose, open);
  if (!open) return null;
  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div ref={dialogRef} className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Cerrar">×</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body
  );
}
