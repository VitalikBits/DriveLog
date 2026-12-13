import { useState, useEffect } from 'react';
import LoginForm from './components/auth/LoginForm';
import RegisterForm from './components/auth/RegisterForm';
import { GaragePage } from './components/garage/GaragePage';
import { FuelPage } from './components/fuel/FuelPage';
import { ServicePage } from './components/service/ServicePage';
import MapsPage from './components/maps/MapsPage';
import { Sidebar } from './components/layout/Sidebar';
import { ReportsPage } from './components/reports/ReportsPage';
import './App.css';
import { authService } from './services/authService';
import { vehicleService } from './services/vehicleService';
import type { User } from './types/auth.types';

export default function App() {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  type Tab =
    | 'garage'
    | 'fuel'
    | 'service'
    | 'reports'
    | 'maps';

  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const savedTab = sessionStorage.getItem('activeTab');

    if (
      savedTab === 'garage' ||
      savedTab === 'fuel' ||
      savedTab === 'service' ||
      savedTab === 'reports' ||
      savedTab === 'maps'
    ) {
      return savedTab;
    }

    return 'garage';
  });

  useEffect(() => {
    sessionStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

  // Динамічний стан користувача
  const [user, setUser] = useState<User | null>(null);
  // Порожній гараж для новозареєстрованого користувача
  const [cars, setCars] = useState<any[]>([]);
  const refreshCars = async () => {
    const updatedCars = await vehicleService.getVehicles();
    setCars(updatedCars);
  };
  const [selectedCarId, setSelectedCarId] = useState<string | null>(null);
  const [primaryCarId, setPrimaryCarId] = useState<string | null>(null);

  // Визначаємо тип вибраного автомобіля
  const selectedCar = cars.find(
    car => String(car.id) === selectedCarId
  );

  const isElectric = selectedCar?.fuel_type === 'ELECTRIC';

  const [areCarPreferencesLoaded, setAreCarPreferencesLoaded] =
    useState(false);

  useEffect(() => {
    if (!isLoggedIn || !user?.id || !areCarPreferencesLoaded) return;

    const key = `selectedCarId_${user.id}`;

    if (selectedCarId !== null) {
      localStorage.setItem(key, selectedCarId);
    } else {
      localStorage.removeItem(key);
    }
  }, [selectedCarId, user?.id, isLoggedIn, areCarPreferencesLoaded]);

  useEffect(() => {
    if (!isLoggedIn || !user?.id || !areCarPreferencesLoaded) return;

    const key = `primaryCarId_${user.id}`;

    if (primaryCarId !== null) {
      localStorage.setItem(key, primaryCarId);
    } else {
      localStorage.removeItem(key);
    }
  }, [primaryCarId, user?.id, isLoggedIn, areCarPreferencesLoaded]);

  const [isLoadingCars, setIsLoadingCars] = useState(true);
  useEffect(() => {
    const handleSessionExpired = () => {
      // Прибираємо недійсний токен
      localStorage.removeItem('access_token');

      // Очищаємо дані поточної сесії
      setAreCarPreferencesLoaded(false);
      setIsLoggedIn(false);
      setCars([]);
      setSelectedCarId(null);
      setPrimaryCarId(null);
      setUser(null);

      // Повертаємо користувача на сторінку входу
      sessionStorage.removeItem('activeTab');
      setActiveTab('garage');
      setIsLogin(true);
    };

    window.addEventListener('auth:session-expired', handleSessionExpired);

    return () => {
      window.removeEventListener('auth:session-expired', handleSessionExpired);
    };
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('access_token');

      if (!token) {
        setIsCheckingAuth(false);
        return;
      }

      try {
        const currentUser = await authService.getMe();

        setUser(currentUser);

        setIsLoggedIn(true);
      } catch (error) {
        console.error('Не вдалося відновити сесію:', error);
        localStorage.removeItem('access_token');
        setIsLoggedIn(false);
      } finally {
        setIsCheckingAuth(false);
      }
    };

    checkAuth();
  }, []);

  useEffect(() => {
    if (!isLoggedIn || !user?.id) {
      setIsLoadingCars(false);
      return;
    }

    let cancelled = false;

    const loadCars = async () => {
      setIsLoadingCars(true);
      setAreCarPreferencesLoaded(false);

      try {
        const data = await vehicleService.getVehicles();

        if (cancelled) return;

        const savedSelectedId = localStorage.getItem(
          `selectedCarId_${user.id}`
        );

        const savedPrimaryId = localStorage.getItem(
          `primaryCarId_${user.id}`
        );

        const validSelectedId =
          savedSelectedId &&
            data.some(car => String(car.id) === savedSelectedId)
            ? savedSelectedId
            : data.length > 0
              ? String(data[0].id)
              : null;

        const validPrimaryId =
          savedPrimaryId &&
            data.some(car => String(car.id) === savedPrimaryId)
            ? savedPrimaryId
            : null;

        setCars(data);
        setSelectedCarId(validSelectedId);
        setPrimaryCarId(validPrimaryId);
        setAreCarPreferencesLoaded(true);
      } catch (error) {
        if (!cancelled) {
          console.error('Помилка завантаження автомобілів:', error);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingCars(false);
        }
      }
    };

    loadCars();

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, user?.id]);

  const handleLoginSuccess = (userData: User) => {
    setAreCarPreferencesLoaded(false);
    setCars([]);
    setSelectedCarId(null);
    setPrimaryCarId(null);
    setUser(userData);
    setIsLoggedIn(true);
  };

  const handleRegisterSuccess = (userData: User) => {
    setAreCarPreferencesLoaded(false);
    setCars([]);
    setSelectedCarId(null);
    setPrimaryCarId(null);
    setUser(userData);
    setIsLoggedIn(true);
  };

  const handleUpdateProfile = async (data: {
    name: string;
    email: string;
    avatar_url?: string | null;
  }): Promise<void> => {
    const updatedUser = await authService.updateProfile(data);
    setUser(updatedUser);
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Помилка виходу з акаунта:', error);
    } finally {
      localStorage.removeItem('access_token');
      sessionStorage.removeItem('activeTab');

      setAreCarPreferencesLoaded(false);
      setIsLoggedIn(false);
      setCars([]);
      setSelectedCarId(null);
      setPrimaryCarId(null);
      setUser(null);

      setIsLogin(true);
      setActiveTab('garage');
    }
  };

  if (isCheckingAuth) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        fontSize: '16px',
        color: '#800000',
      }}>
        Перевірка авторизації...
      </div>
    );
  }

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
        isElectric={isElectric}
        onTabChange={(tab) => setActiveTab(tab)}
        userName={user?.name || 'Користувач'}
        userEmail={user?.email || ''}
        userCreatedAt={user?.created_at}
        userAvatarUrl={user?.avatar_url}
        carsCount={cars.length}
        onLogout={handleLogout}
        onUpdateProfile={handleUpdateProfile}
      />

      <div className="main-scroll-container" style={{ flex: 1, overflowY: 'auto' }}>
        {activeTab === 'garage' && (
          <GaragePage
            cars={cars}
            setCars={setCars}
            selectedCarId={selectedCarId}
            setSelectedCarId={setSelectedCarId}
            primaryCarId={primaryCarId}
            setPrimaryCarId={setPrimaryCarId}
          />
        )}
        {activeTab === 'fuel' && (
          isLoadingCars
            ? <div style={{ padding: '40px' }}>Завантаження автомобілів...</div>
            : <FuelPage
              cars={cars}
              selectedCarId={selectedCarId}
              setSelectedCarId={setSelectedCarId}
              onCarsUpdated={refreshCars}
            />
        )}
        {activeTab === 'service' && (
          isLoadingCars
            ? <div style={{ padding: '40px' }}>Завантаження автомобілів...</div>
            : <ServicePage
              cars={cars}
              selectedCarId={selectedCarId}
              setSelectedCarId={setSelectedCarId}
              onCarsUpdated={refreshCars}
            />
        )}
        {activeTab === 'reports' && (
          <ReportsPage
            cars={cars}
            selectedCarId={selectedCarId}
            setSelectedCarId={setSelectedCarId}
          />
        )}

        {activeTab === 'maps' && (
          <MapsPage
            key={selectedCar?.fuel_type ?? 'no-car'}
            fuelType={selectedCar?.fuel_type}
          />
        )}
      </div>
    </div>
  );
}