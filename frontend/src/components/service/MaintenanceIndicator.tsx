
import styles from './MaintenanceIndicator.module.css';
import type { MaintenanceStatus } from '../../types/service.types';

interface MaintenanceIndicatorProps {
  maintenance: MaintenanceStatus;
  initialMileage: number;
}

// Поріг попередження про наближення ТО
const WARNING_THRESHOLD_KM = 2500;

const formatNumber = (value: number) =>
  value.toLocaleString('uk-UA');

export const MaintenanceIndicator = ({
  maintenance,
  initialMileage,
}: MaintenanceIndicatorProps) => {

  const {
    current_mileage,
    last_maintenance_mileage,
    interval_km,
    km_until_next_service,
    needs_service,
  } = maintenance;

  // Початковий пробіг або пробіг останнього ТО
  const baselineMileage =
    last_maintenance_mileage ?? initialMileage;

  // Фактичний пробіг після останнього ТО
  const drivenMileage = Math.max(
    0,
    current_mileage - baselineMileage
  );

  // Прогрес обмежений діапазоном від 0 до 100%
  const progress = interval_km > 0
    ? Math.min(100, (drivenMileage / interval_km) * 100)
    : 0;

  // Визначення стану технічного обслуговування
  const status = needs_service
    ? 'danger'
    : km_until_next_service <= WARNING_THRESHOLD_KM
      ? 'warning'
      : 'normal';

  const statusLabels = {
    normal: 'ТО непотрібне',
    warning: 'Наближається ТО',
    danger: 'Потрібне ТО',
  };

  return (
    <section className={styles.card}>

      <div className={styles.header}>
        <h2 className={styles.title}>
          Наступне технічне обслуговування
        </h2>

        <span
          className={`${styles.badge} ${styles[status]}`}
        >
          {statusLabels[status]}
        </span>
      </div>

      <div className={styles.mileageInfo}>

        <div className={styles.mileageBlock}>
          <span className={styles.label}>
            {last_maintenance_mileage === null
              ? 'Пробіг від початкового'
              : 'Пробіг після останнього ТО'}
          </span>

          <span className={styles.value}>
            {formatNumber(drivenMileage)} км
          </span>
        </div>

        <div className={`${styles.mileageBlock} ${styles.remaining}`}>
          <span className={styles.label}>
            Залишилося
          </span>

          <span className={styles.value}>
            {formatNumber(km_until_next_service)} км
          </span>
        </div>

      </div>

      <div
        className={styles.progressTrack}
        role="progressbar"
        aria-label="Прогрес до наступного ТО"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
      >
        <div
          className={styles.progressFill}
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className={styles.progressLabels}>
        <span>0 км</span>
        <span>{formatNumber(interval_km)} км</span>
      </div>

    </section>
  );
};
