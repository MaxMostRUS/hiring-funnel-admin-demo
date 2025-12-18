import React from 'react';

export function Dialog({ children, open }) {
  if (!open) return null;
  return <div className="dialog-backdrop">{children}</div>;
}

export function DialogContent({ children, className = '' }) {
  return <div className={`dialog-content ${className}`}>{children}</div>;
}

export function DialogHeader({ children }) {
  return <div className="dialog-header">{children}</div>;
}

export function DialogTitle({ children }) {
  return <h3 className="dialog-title">{children}</h3>;
}

export function DialogDescription({ children }) {
  return <div className="dialog-desc">{children}</div>;
}

export default Dialog;
