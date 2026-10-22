import React, { useState, useRef, useEffect } from 'react';
import { Home, Fuel, Wrench, BarChart2, Settings, LogOut, User } from 'lucide-react';
import { ProfileModal } from './ProfileModal';
import styles from './Sidebar.module.css';

interface SidebarProps {
  activeTab?: string;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab = 'garage', onLogout }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  
  // Динамічний стан даних користувача
  const [userData, setUserData] = useState({
    name: 'Вікторія',
    email: 'viktoriya@example.com'
  });

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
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

  const handleSaveProfile = (updatedUser: { name: string; email: string }) => {
    setUserData(updatedUser);
  };

  return (
    <>
      <aside className={styles.sidebar}>
        <div className={styles.logoContainer}>
          <div className={styles.logoBadge}>D</div>
          <span className={styles.logoText}>DriveLog</span>
        </div>

        <nav className={styles.navMenu}>
          <button className={`${styles.navItem} ${activeTab === 'garage' ? styles.active : ''}`}>
            <Home size={18} />
            <span>Гараж</span>
          </button>
          <button className={`${styles.navItem} ${activeTab === 'fuel' ? styles.active : ''}`}>
            <Fuel size={18} />
            <span>Заправки</span>
          </button>
          <button className={`${styles.navItem} ${activeTab === 'service' ? styles.active : ''}`}>
            <Wrench size={18} />
            <span>Сервіс</span>
          </button>
          <button className={`${styles.navItem} ${activeTab === 'reports' ? styles.active : ''}`}>
            <BarChart2 size={18} />
            <span>Звіти</span>
          </button>
          <button className={`${styles.navItem} ${activeTab === 'settings' ? styles.active : ''}`}>
            <Settings size={18} />
            <span>Налаштування</span>
          </button>
        </nav>

        {/* Блок профілю з випадаючим меню */}
        <div className={styles.profileContainer} ref={menuRef}>
          {isMenuOpen && (
            <div className={styles.dropdownMenu}>
              <button className={styles.dropdownItem} onClick={handleProfileClick}>
                <User size={16} />
                <span>Мій профіль</span>
              </button>
              <div className={styles.dropdownDivider} />
              <button className={`${styles.dropdownItem} ${styles.logoutItem}`} onClick={handleLogoutClick}>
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
              {userData.name.charAt(0).toUpperCase() || 'В'}
            </div>
            <div className={styles.userInfo}>
              <span className={styles.userName}>{userData.name}</span>
              <span className={styles.userEmail}>{userData.email}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Модальне вікно профілю */}
      <ProfileModal 
        isOpen={isProfileOpen} 
        onClose={() => setIsProfileOpen(false)}
        currentUser={userData}
        onSave={handleSaveProfile}
      />
    </>
  );
};