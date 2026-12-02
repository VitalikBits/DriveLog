import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Fuel,
  Zap,
  Wrench,
  BarChart2,
  Map,
  LogOut,
  User,
} from 'lucide-react';
import { ProfileModal } from './ProfileModal';
import styles from './Sidebar.module.css';

interface SidebarProps {
  activeTab?: string;
  isElectric?: boolean;
  onTabChange?: (
    tab: 'garage' | 'fuel' | 'service' | 'reports' | 'maps'
  ) => void;
  onLogout?: () => void;
  userName?: string;
  userEmail?: string;
  carsCount?: number;
  userCreatedAt?: string;
  onUpdateProfile?: (data: {
    name: string;
    email: string;
    avatar_url?: string | null;
  }) => Promise<void>;
  userAvatarUrl?: string | null;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab = 'garage',
  isElectric = false,
  onTabChange,
  onLogout,
  userName = '',
  userEmail = '',
  userCreatedAt,
  carsCount = 0,
  onUpdateProfile,
  userAvatarUrl
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const [userData, setUserData] = useState({
    name: userName,
    email: userEmail
  });

  useEffect(() => {
    setUserData({
      name: userName,
      email: userEmail
    });
  }, [userName, userEmail]);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () =>
      document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogoutClick = () => {
    setIsMenuOpen(false);

    if (onLogout) {
      onLogout();
    } else {
      window.location.href = '/login';
    }
  };

  const handleProfileClick = () => {
    setIsMenuOpen(false);
    setIsProfileOpen(true);
  };

  const handleSaveProfile = async (updatedUser: {
    name: string;
    email: string;
    avatar_url?: string | null;
  }): Promise<void> => {
    if (!onUpdateProfile) {
      throw new Error('Оновлення профілю недоступне');
    }

    await onUpdateProfile(updatedUser);

    setUserData({
      name: updatedUser.name,
      email: updatedUser.email,
    });
  };

  const displayName = userData.name.trim() || 'Користувач';
  const displayEmail = userData.email.trim() || 'Введіть пошту';
  const avatarLetter = displayName.charAt(0).toUpperCase() || 'U';

  return (
    <>
      <aside className={styles.sidebar}>
        <div className={styles.logoContainer}>
          <div className={styles.logoBadge}>D</div>
          <span className={styles.logoText}>DriveLog</span>
        </div>

        <nav className={styles.navMenu}>
          <button
            className={`${styles.navItem} ${
              activeTab === 'garage' ? styles.active : ''
            }`}
            onClick={() => onTabChange?.('garage')}
          >
            <Home size={18} />
            <span>Гараж</span>
          </button>

          <button
            className={`${styles.navItem} ${
              activeTab === 'fuel' ? styles.active : ''
            }`}
            onClick={() => onTabChange?.('fuel')}
          >
            {isElectric ? <Zap size={18} /> : <Fuel size={18} />}
            <span>{isElectric ? 'Зарядки' : 'Заправки'}</span>
          </button>

          <button
            className={`${styles.navItem} ${
              activeTab === 'service' ? styles.active : ''
            }`}
            onClick={() => onTabChange?.('service')}
          >
            <Wrench size={18} />
            <span>Сервіс</span>
          </button>

          <button
            className={`${styles.navItem} ${
              activeTab === 'reports' ? styles.active : ''
            }`}
            onClick={() => onTabChange?.('reports')}
          >
            <BarChart2 size={18} />
            <span>Звіти</span>
          </button>

          <button
            className={`${styles.navItem} ${
              activeTab === 'maps' ? styles.active : ''
            }`}
            onClick={() => onTabChange?.('maps')}
          >
            <Map size={18} />
            <span>Карта</span>
          </button>
        </nav>

        {/* Блок профілю з випадаючим меню */}
        <div className={styles.profileContainer} ref={menuRef}>
          {isMenuOpen && (
            <div className={styles.dropdownMenu}>
              <button
                className={styles.dropdownItem}
                onClick={handleProfileClick}
              >
                <User size={16} />
                <span>Мій профіль</span>
              </button>

              <div className={styles.dropdownDivider} />

              <button
                className={`${styles.dropdownItem} ${styles.logoutItem}`}
                onClick={handleLogoutClick}
              >
                <LogOut size={16} />
                <span>Вийти з акаунту</span>
              </button>
            </div>
          )}

          <div
            className={styles.userProfile}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            title="Клікніть для керування акаунтом"
          >
            <div className={styles.avatar}>
              {userAvatarUrl ? (
                <img
                  src={userAvatarUrl}
                  alt="Аватар користувача"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    borderRadius: '50%',
                  }}
                />
              ) : (
                avatarLetter
              )}
            </div>

            <div className={styles.userInfo}>
              <span className={styles.userName}>
                {displayName}
              </span>
              <span className={styles.userEmail}>
                {displayEmail}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Модальне вікно профілю */}
      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        currentUser={{
          ...userData,
          avatar_url: userAvatarUrl,
        }}
        onSave={handleSaveProfile}
        userCreatedAt={userCreatedAt}
        carsCount={carsCount}
      />
    </>
  );
};