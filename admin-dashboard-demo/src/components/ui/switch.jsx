import React from 'react';

export function Switch({ checked = false, onCheckedChange = () => {} }) {
  return (
    <input type="checkbox" checked={!!checked} onChange={(e) => onCheckedChange(e.target.checked)} />
  );
}

export default Switch;
