import React from 'react';

export function Input(props) {
  const { className = '', ...rest } = props;
  return <input className={`input ${className}`} {...rest} />;
}

export default Input;
