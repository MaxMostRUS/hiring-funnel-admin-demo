import React from 'react';

export function Select({ children, value, onValueChange, className = '' }) {
  return <div className={`select ${className}`}>{children}</div>;
}

export function SelectTrigger({ children, className = '' }) {
  return <div className={`select-trigger ${className}`}>{children}</div>;
}

export function SelectValue({ placeholder }) {
  return <span className="select-value">{placeholder}</span>;
}

export function SelectContent({ children }) {
  return <div className="select-content">{children}</div>;
}

export function SelectItem({ value, children }) {
  return <div className="select-item" data-value={value}>{children}</div>;
}

export default Select;
