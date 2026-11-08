import { useState } from 'react';
import LoginForm from './components/auth/LoginForm';
import RegisterForm from './components/auth/RegisterForm';
import { GaragePage } from './components/garage/GaragePage';
import { FuelPage } from './components/fuel/FuelPage';
import { Sidebar } from './components/layout/Sidebar';
import './App.css';

export default function App() {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState<'garage' | 'fuel' | 'service' | 'reports' | 'settings'>('garage');

  // Динамічний стан користувача
  const [user, setUser] = useState<{ name: string; email: string }>({
    name: 'Гість',
    email: '',
  });

  // Порожній гараж для новозареєстрованого користувача
  const [cars, setCars] = useState<any[]>([]);
  const [selectedCarId, setSelectedCarId] = useState<number>(0);

  const handleLoginSuccess = (userData?: { name?: string; email?: string }) => {
    if (userData) {
      setUser({
        name: userData.name || userData.email?.split('@')[0] || 'Користувач',
        email: userData.email || '',
      });
    }
    setIsLoggedIn(true);
  };

  const handleRegisterSuccess = (userData?: { name?: string; email?: string }) => {
    if (userData) {
      setUser({
        name: userData.name || userData.email?.split('@')[0] || 'Користувач',
        email: userData.email || '',
      });
    }
    // Для нового користувача гараж порожній
    setCars([]);
    setSelectedCarId(0);
    setIsLoggedIn(true);
  };

  if (!isLoggedIn) {
    return (
      <div className="auth-page">
        <div className="auth-sidebar">
          <div className="brand-header">
            <div className="brand-logo">D</div>
            <span className="brand-name">DriveLog</span>
          </div>

          <div className="sidebar-content">
            <div className="badge">
              <span>🚗</span> Система обліку авто
            </div>
            
            <h1 className="sidebar-title">
              Контроль витрат вашого авто<br />
              в одному місці
            </h1>
            <p className="sidebar-subtitle">
              Відстежуйте заправки, сервіси та пробіг без зайвих зусиль
            </p>

            <div className="car-card">
              <div className="car-card-header">
                <span className="car-name">Volkswagen Passat B8</span>
                <span className="car-status">В гаражі</span>
              </div>
              <div className="car-card-details">
                <div>Пробіг: <strong>185 000 км</strong></div>
                <div className="car-card-divider"></div>
                <div>Витрата: <strong className="green-text">6.2 л / 100 км</strong></div>
              </div>
            </div>

            <div className="features-list">
              <div className="feature-item">
                <span className="feature-icon">🧮</span>
                <span>Автоматичний розрахунок витрат</span>
              </div>
              <div className="feature-item">
                <span className="feature-icon">⛽</span>
                <span>Зручна статистика заправок</span>
              </div>
              <div className="feature-item">
                <span className="feature-icon">🚘</span>
                <span>Управління кількома авто</span>
              </div>
            </div>
          </div>

          <div className="sidebar-footer">
            © 2026 DriveLog. Всі права захищені.
          </div>
        </div>

        <div className="auth-main">
          {isLogin ? (
            <LoginForm 
              onSwitchToRegister={() => setIsLogin(false)} 
              onLoginSuccess={handleLoginSuccess}
            />
          ) : (
            <RegisterForm 
              onSwitchToLogin={() => setIsLogin(true)} 
              onRegisterSuccess={handleRegisterSuccess}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#faf9fa', overflow: 'hidden' }}>
      <Sidebar 
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        userName={user.name}
        userEmail={user.email}
        onLogout={() => {
          setIsLoggedIn(false);
          setIsLogin(true);
          setActiveTab('garage');
        }} 
      />

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {activeTab === 'garage' && (
          <GaragePage 
            cars={cars} 
            setCars={setCars} 
            selectedCarId={selectedCarId} 
            setSelectedCarId={setSelectedCarId} 
          />
        )}
        {activeTab === 'fuel' && (
          <FuelPage cars={cars} />
        )}
        {activeTab === 'service' && <div style={{ padding: '40px' }}><h2>Сервіс</h2></div>}
        {activeTab === 'reports' && <div style={{ padding: '40px' }}><h2>Звіти</h2></div>}
        {activeTab === 'settings' && <div style={{ padding: '40px' }}><h2>Налаштування</h2></div>}
      </div>
    </div>
  );
}