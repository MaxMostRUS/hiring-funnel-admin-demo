import React from 'react';

export function Button({ children, onClick, className = '', variant, disabled }) {
  const cls = `btn ${variant ? 'btn-' + variant : ''} ${className}`;
  return (
    <button className={cls} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export default Button;
