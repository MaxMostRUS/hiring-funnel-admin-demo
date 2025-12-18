import React from 'react';

export function Tabs({ children, defaultValue }) {
  return <div className="tabs">{children}</div>;
}

export function TabsList({ children, className = '' }) {
  return <div className={`tabs-list ${className}`}>{children}</div>;
}

export function TabsTrigger({ children, value, className = '' }) {
  return <button className={`tabs-trigger ${className}`}>{children}</button>;
}

export function TabsContent({ children, value, className = '' }) {
  return <div className={`tabs-content ${className}`}>{children}</div>;
}

export default Tabs;
