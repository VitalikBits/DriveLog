import React from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { GaragePage } from './components/garage/GaragePage';
import './App.css';

export function App() {
  return (
    <div style={{ display: 'flex', width: '100vw', height: '100vh', overflow: 'hidden', backgroundColor: '#f9fafb' }}>
      <Sidebar activeTab="garage" />
      <div style={{ flex: 1, height: '100vh', overflowY: 'auto' }}>
        <GaragePage />
      </div>
    </div>
  );
}

export default App;