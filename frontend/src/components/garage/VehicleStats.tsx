import React from 'react';
import { Fuel, Wrench, Wallet, Zap } from 'lucide-react';
import styles from './VehicleStats.module.css';

interface VehicleStatsProps {
  fuelType?: string;
}

export const VehicleStats: React.FC<VehicleStatsProps> = ({ fuelType = 'Дизель' }) => {
  const isElectric = fuelType.toLowerCase().includes('електро') || fuelType.toLowerCase().includes('ev');

  return (
    <div className={styles.statsContainer}>
      <div className={styles.statCard}>
        <div className={styles.statHeader}>
          {isElectric ? <Zap size={15} className={styles.iconRed} /> : <Fuel size={15} className={styles.iconRed} />}
          <span className={styles.statLabel}>{isElectric ? 'Останнє заряджання' : 'Останнє заправляння'}</span>
        </div>
        <div className={styles.statBody}>
          <div className={styles.statValue}>
            {isElectric ? '16.5 кВт·год / 100 км' : '7.8 л / 100 км'}
          </div>
          <div className={styles.statSubtext}>
            {isElectric ? 'Зарядка 2 дні тому' : 'Заправка 3 дні тому'}
          </div>
        </div>
      </div>

      <div className={styles.statCard}>
        <div className={styles.statHeader}>
          <Wrench size={15} className={styles.iconRed} />
          <span className={styles.statLabel}>До наступного ТО</span>
        </div>
        <div className={styles.statBody}>
          <div className={styles.statValue}>3 200 км</div>
          <div className={styles.statSubtextGreen}>
            {isElectric ? 'Рекомендовано: Перевірка гальм' : 'Рекомендовано: Заміна мастила'}
          </div>
        </div>
      </div>

      <div className={styles.statCard}>
        <div className={styles.statHeader}>
          <Wallet size={15} className={styles.iconRed} />
          <span className={styles.statLabel}>Витрати у Жовтні</span>
        </div>
        <div className={styles.statBody}>
          <div className={styles.statValue}>4 850 грн</div>
          <div className={styles.statSubtext}>
            {isElectric ? 'Енергія: 2 400 грн • Сервіс: 2 450 грн' : 'Паливо: 3 200 грн • Сервіс: 1 650 грн'}
          </div>
        </div>
      </div>
    </div>
  );
};