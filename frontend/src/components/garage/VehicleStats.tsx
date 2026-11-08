import React from 'react';
import { Fuel, Wrench, Wallet, Zap } from 'lucide-react';
import styles from './VehicleStats.module.css';

interface VehicleStatsProps {
  fuelType?: string;
  refuelsCount?: number; // Кількість заправок для перевірки
}

export const VehicleStats: React.FC<VehicleStatsProps> = ({ fuelType = 'Дизель', refuelsCount = 0 }) => {
  const isElectric = fuelType.toLowerCase().includes('електро') || fuelType.toLowerCase().includes('ev') || fuelType === 'ELECTRIC';

  const monthNamesGenitive = [
    "у січні", "у лютому", "у березні", "у квітні", 
    "у травні", "у червні", "у липні", "у серпні", 
    "у вересні", "у жовтні", "у листопаді", "у грудні"
  ];
  const currentMonthName = monthNamesGenitive[new Date().getMonth()];

  const hasData = refuelsCount > 0;

  return (
    <div className={styles.statsContainer}>
      <div className={styles.statCard}>
        <div className={styles.statHeader}>
          {isElectric ? <Zap size={15} className={styles.iconRed} /> : <Fuel size={15} className={styles.iconRed} />}
          <span className={styles.statLabel}>{isElectric ? 'Останнє заряджання' : 'Останнє заправляння'}</span>
        </div>
        <div className={styles.statBody}>
          <div className={styles.statValue}>
            {hasData ? (isElectric ? '16.5 кВт·год / 100 км' : '7.8 л / 100 км') : '—'}
          </div>
          <div className={styles.statSubtext}>
            {hasData ? (isElectric ? 'Зарядка 2 дні тому' : 'Заправка 3 дні тому') : 'Немає даних'}
          </div>
        </div>
      </div>

      <div className={styles.statCard}>
        <div className={styles.statHeader}>
          <Wrench size={15} className={styles.iconRed} />
          <span className={styles.statLabel}>До наступного ТО</span>
        </div>
        <div className={styles.statBody}>
          <div className={styles.statValue}>{hasData ? '3 200 км' : '—'}</div>
          <div className={styles.statSubtextGreen}>
            {hasData ? (isElectric ? 'Рекомендовано: Перевірка гальм' : 'Рекомендовано: Заміна мастила') : 'Немає даних'}
          </div>
        </div>
      </div>

      <div className={styles.statCard}>
        <div className={styles.statHeader}>
          <Wallet size={15} className={styles.iconRed} />
          <span className={styles.statLabel}>Витрати {currentMonthName}</span>
        </div>
        <div className={styles.statBody}>
          <div className={styles.statValue}>{hasData ? '4 850 грн' : '—'}</div>
          <div className={styles.statSubtext}>
            {hasData ? (isElectric ? 'Енергія: 2 400 грн • Сервіс: 2 450 грн' : 'Паливо: 3 200 грн • Сервіс: 1 650 грн') : 'Немає даних'}
          </div>
        </div>
      </div>
    </div>
  );
};