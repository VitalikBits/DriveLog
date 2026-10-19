import { useState } from 'react';
import LoginForm from './components/auth/LoginForm';
import RegisterForm from './components/auth/RegisterForm';
import './App.css';

function App() {
  // Стан для перемикання між формою входу ('login') та реєстрації ('register')
  const [isLogin, setIsLogin] = useState(true);

  return (
    <div className="auth-page">
      {/* Ліва брендова панель */}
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

          {/* Картка автомобіля */}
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

          {/* Перелік фіч */}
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

      {/* Права частина з формою */}
      <div className="auth-main">
        {isLogin ? (
          <LoginForm onSwitchToRegister={() => setIsLogin(false)} />
        ) : (
          <RegisterForm onSwitchToLogin={() => setIsLogin(true)} />
        )}
      </div>
    </div>
  );
}

export default App;