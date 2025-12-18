import React from 'react';

export function Slider({ value = [0], onValueChange = () => {}, min = 0, max = 100, step = 1 }) {
  const v = value[0];
  return (
    <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => onValueChange([Number(e.target.value)])} />
  );
}

export default Slider;
