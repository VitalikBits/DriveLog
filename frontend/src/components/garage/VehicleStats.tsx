import React from 'react';
import { Fuel, Wrench, Wallet, Zap } from 'lucide-react';
import styles from './VehicleStats.module.css';

interface VehicleStatsProps {
  fuelType?: string;
  refuelsCount?: number;
  totalSpentThisMonth?: number;
  lastRefuelInfo?: string;
  averageConsumption?: string; // Реальна середня витрата, якщо розраховується
  nextServiceMileage?: string; // Інформація про наступне ТО з бекенда
}

export const VehicleStats: React.FC<VehicleStatsProps> = ({
  fuelType = 'Дизель',
  refuelsCount = 0,
  totalSpentThisMonth = 0,
  lastRefuelInfo,
  averageConsumption,
  nextServiceMileage
}) => {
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
      {/* 1. Останнє заправляння / заряджання */}
      <div className={styles.statCard}>
        <div className={styles.statHeader}>
          {isElectric ? <Zap size={15} className={styles.iconRed} /> : <Fuel size={15} className={styles.iconRed} />}
          <span className={styles.statLabel}>{isElectric ? 'Останнє заряджання' : 'Останнє заправляння'}</span>
        </div>
        <div className={styles.statBody}>
          <div className={styles.statValue}>
            {lastRefuelInfo || averageConsumption || '—'}
          </div>
          <div className={styles.statSubtext}>
            {hasData
              ? (isElectric ? 'Згідно з історією зарядок' : 'Згідно з історією заправок')
              : 'Немає даних'}
          </div>
        </div>
      </div>

      {/* 2. До наступного ТО */}
      <div className={styles.statCard}>
        <div className={styles.statHeader}>
          <Wrench size={15} className={styles.iconRed} />
          <span className={styles.statLabel}>До наступного ТО</span>
        </div>
        <div className={styles.statBody}>
          <div className={styles.statValue}>
            {hasData ? (nextServiceMileage || '—') : '—'}
          </div>
          <div className={styles.statSubtextGreen}>
            {hasData ? 'Дані обслуговування' : 'Немає даних'}
          </div>
        </div>
      </div>

      {/* 3. Витрати за місяць */}
      <div className={styles.statCard}>
        <div className={styles.statHeader}>
          <Wallet size={15} className={styles.iconRed} />
          <span className={styles.statLabel}>Витрати {currentMonthName}</span>
        </div>
        <div className={styles.statBody}>
          <div className={styles.statValue}>
            {hasData ? `${totalSpentThisMonth.toLocaleString('uk-UA')} грн` : '—'}
          </div>
          <div className={styles.statSubtext}>
            {hasData ? (isElectric ? 'Витрати на енергію' : 'Витрати на пальне') : 'Немає даних'}
          </div>
        </div>
      </div>
    </div>
  );
};