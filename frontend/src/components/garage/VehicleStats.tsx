import React from 'react';
import { Fuel, Wrench, Wallet, Zap } from 'lucide-react';
import type { MaintenanceStatus } from '../../types/service.types';
import styles from './VehicleStats.module.css';

interface VehicleStatsProps {
  fuelType?: string;
  refuelsCount?: number;
  totalSpentThisMonth?: number;
  hasMonthlyExpenses?: boolean;
  isRefuelsLoading?: boolean;
  refuelsError?: boolean;
  lastRefuelInfo?: string;
  averageConsumption?: string;

  // Дані технічного обслуговування
  maintenanceStatus?: MaintenanceStatus | null;
  isMaintenanceLoading?: boolean;
  maintenanceError?: boolean;
}

export const VehicleStats: React.FC<VehicleStatsProps> = ({
  fuelType = 'Дизель',
  refuelsCount = 0,
  totalSpentThisMonth = 0,
  hasMonthlyExpenses = false,
  isRefuelsLoading = false,
  refuelsError = false,
  lastRefuelInfo,
  averageConsumption,
  maintenanceStatus = null,
  isMaintenanceLoading = false,
  maintenanceError = false
}) => {
  const isElectric =
    fuelType.toLowerCase().includes('електро') ||
    fuelType.toLowerCase().includes('ev') ||
    fuelType === 'ELECTRIC';

  const monthNamesGenitive = [
    'у січні', 'у лютому', 'у березні', 'у квітні',
    'у травні', 'у червні', 'у липні', 'у серпні',
    'у вересні', 'у жовтні', 'у листопаді', 'у грудні'
  ];

  const currentMonthName =
    monthNamesGenitive[new Date().getMonth()];

  // Наявність записів заправок або зарядок
  const hasData = refuelsCount > 0;

  // Стани завантаження загальних витрат
  const isExpensesLoading =
    isRefuelsLoading || isMaintenanceLoading;

  const expensesError =
    refuelsError || maintenanceError;

  // Формування статистики технічного обслуговування
  let maintenanceValue = '—';
  let maintenanceText = 'Немає даних';
  let maintenanceClass = styles.statSubtext;

  if (isMaintenanceLoading) {
    maintenanceText = 'Завантаження...';
  } else if (maintenanceError) {
    maintenanceText = 'Не вдалося завантажити дані';
    maintenanceClass = styles.statSubtextRed;
  } else if (maintenanceStatus) {
    const remaining = maintenanceStatus.km_until_next_service;

    maintenanceValue = `${remaining.toLocaleString('uk-UA')} км`;

    if (maintenanceStatus.needs_service) {
      maintenanceText = 'Потрібне ТО';
      maintenanceClass = styles.statSubtextRed;
    } else if (remaining <= 2500) {
      maintenanceText = 'Наближається ТО';
      maintenanceClass = styles.statSubtextOrange;
    } else {
      maintenanceText = 'ТО непотрібне';
      maintenanceClass = styles.statSubtextGreen;
    }
  }

  return (
    <div className={styles.statsContainer}>

      {/* 1. Останнє заправляння / заряджання */}
      <div className={styles.statCard}>
        <div className={styles.statHeader}>
          {isElectric
            ? <Zap size={15} className={styles.iconRed} />
            : <Fuel size={15} className={styles.iconRed} />
          }

          <span className={styles.statLabel}>
            {isElectric
              ? 'Останнє заряджання'
              : 'Останнє заправляння'}
          </span>
        </div>

        <div className={styles.statBody}>
          <div className={styles.statValue}>
            {isRefuelsLoading || refuelsError
              ? '—'
              : lastRefuelInfo || averageConsumption || '—'}
          </div>

          <div className={
            refuelsError
              ? styles.statSubtextRed
              : styles.statSubtext
          }>
            {isRefuelsLoading
              ? 'Завантаження...'
              : refuelsError
                ? 'Не вдалося завантажити дані'
                : hasData
                  ? (isElectric
                    ? 'Згідно з історією зарядок'
                    : 'Згідно з історією заправок')
                  : 'Немає даних'}
          </div>
        </div>
      </div>

      {/* 2. До наступного ТО */}
      <div className={styles.statCard}>
        <div className={styles.statHeader}>
          <Wrench size={15} className={styles.iconRed} />

          <span className={styles.statLabel}>
            До наступного ТО
          </span>
        </div>

        <div className={styles.statBody}>
          <div className={styles.statValue}>
            {maintenanceValue}
          </div>

          <div className={maintenanceClass}>
            {maintenanceText}
          </div>
        </div>
      </div>

      {/* 3. Витрати за місяць */}
      <div className={styles.statCard}>
        <div className={styles.statHeader}>
          <Wallet size={15} className={styles.iconRed} />

          <span className={styles.statLabel}>
            Витрати {currentMonthName}
          </span>
        </div>

        <div className={styles.statBody}>
          <div className={styles.statValue}>
            {!isExpensesLoading &&
              !expensesError &&
              hasMonthlyExpenses
              ? `${totalSpentThisMonth.toLocaleString('uk-UA', {
                maximumFractionDigits: 2
              })} грн`
              : '—'}
          </div>

          <div className={
            expensesError
              ? styles.statSubtextRed
              : styles.statSubtext
          }>
            {isExpensesLoading
              ? 'Завантаження...'
              : expensesError
                ? 'Не вдалося завантажити дані'
                : hasMonthlyExpenses
                  ? (isElectric
                    ? 'Енергія та обслуговування'
                    : 'Пальне та обслуговування')
                  : 'Немає даних'}
          </div>
        </div>
      </div>

    </div>
  );
};