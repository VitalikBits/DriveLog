import React from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { FuelPage } from './components/fuel/FuelPage';
import './App.css';

export default function App() {
  return (
    <div style={{ display: 'flex', width: '100vw', height: '100vh', overflow: 'hidden', backgroundColor: '#f9fafb' }}>
      <Sidebar activeTab="fuel" />
      <div style={{ flex: 1, height: '100vh', overflow: 'auto' }}>
        <FuelPage />
      </div>
    </div>
  );
}