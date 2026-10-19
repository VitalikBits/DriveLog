import React from 'react';
import { Home, Fuel, Wrench, BarChart2, Settings } from 'lucide-react';
import styles from './Sidebar.module.css';

interface SidebarProps {
  activeTab?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab = 'garage' }) => {
  return (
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

      <div className={styles.userProfile}>
        <div className={styles.avatar}>В</div>
        <div className={styles.userInfo}>
          <span className={styles.userName}>Вікторія</span>
          <span className={styles.userEmail}>viktoriya@exam...</span>
        </div>
      </div>
    </aside>
  );
};