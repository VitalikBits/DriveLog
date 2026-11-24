
import styles from './ServiceDetailsModal.module.css';

import type { Vehicle } from '../../types/vehicle.types';
import type {
  ServiceLog,
  ServiceCategory,
} from '../../types/service.types';

// Властивості модального вікна
interface ServiceDetailsModalProps {
  serviceLog: ServiceLog;
  vehicle: Vehicle;
  onClose: () => void;
  onEdit: () => void;
}

// Українські назви категорій
const categoryLabels: Record<ServiceCategory, string> = {
  OIL: 'Олива',
  BRAKES: 'Гальма',
  SUSPENSION: 'Підвіска',
  PARTS: 'Запчастини',
  LABOR: 'Роботи',
  OTHER: 'Інше',
};

// Форматування дати
const formatDate = (date: string) =>
  date.split('-').reverse().join('.');

// Форматування числових значень
const formatNumber = (value: number) =>
  value.toLocaleString('uk-UA', {
    maximumFractionDigits: 2,
  });

export const ServiceDetailsModal = ({
  serviceLog,
  vehicle,
  onClose,
  onEdit,
}: ServiceDetailsModalProps) => {

  const categoryLabel =
    categoryLabels[serviceLog.category];

  const description =
    serviceLog.description?.trim() || 'Опис відсутній';

  const serviceLocation =
    serviceLog.service_location?.trim() || 'Не вказано';

  // Формуємо короткий заголовок із опису робіт
  const title =
    description.length > 80
      ? `${description.slice(0, 80).trimEnd()}…`
      : description;

  return (
    <div
      className={styles.overlay}
      onClick={onClose}
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-details-title"
        onClick={event => event.stopPropagation()}
      >

        {/* Заголовок модального вікна */}
        <div className={styles.header}>
          <h2
            id="service-details-title"
            className={styles.title}
          >
            Деталі обслуговування
          </h2>

          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Закрити"
          >
            ✕
          </button>
        </div>

        <div className={styles.content}>

          {/* Основна інформація про запис */}
          <div className={styles.recordHeader}>

            <div className={styles.recordInfo}>
              <h3 className={styles.recordTitle}>
                {title}
              </h3>

              <span className={styles.recordMeta}>
                {formatDate(serviceLog.date)}
                {' · '}
                {formatNumber(serviceLog.mileage)} км
              </span>
            </div>

            <span className={styles.categoryBadge}>
              {categoryLabel}
            </span>

          </div>

          <div className={styles.divider} />

          {/* Автомобіль та місце обслуговування */}
          <div className={styles.infoGrid}>

            <div className={styles.infoBlock}>
              <span className={styles.label}>
                Автомобіль
              </span>

              <span className={styles.value}>
                {vehicle.brand} {vehicle.model}
              </span>
            </div>

            <div className={styles.infoBlock}>
              <span className={styles.label}>
                Місце обслуговування
              </span>

              <span className={styles.value}>
                {serviceLocation}
              </span>
            </div>

          </div>

          {/* Повний опис виконаних робіт */}
          <div className={styles.descriptionBlock}>
            <span className={styles.label}>
              Опис виконаних робіт
            </span>

            <p className={styles.description}>
              {description}
            </p>
          </div>

          <div className={styles.divider} />

          {/* Вартість обслуговування */}
          <div className={styles.infoGrid}>

            <div className={styles.infoBlock}>
              <span className={styles.label}>
                Запчастини
              </span>

              <span className={styles.costValue}>
                {formatNumber(serviceLog.parts_cost)} грн
              </span>
            </div>

            <div className={styles.infoBlock}>
              <span className={styles.label}>
                Роботи
              </span>

              <span className={styles.costValue}>
                {formatNumber(serviceLog.labor_cost)} грн
              </span>
            </div>

          </div>

          {/* Загальна сума з бекенду */}
          <div className={styles.totalBox}>

            <span className={styles.totalLabel}>
              Загальна сума
            </span>

            <span className={styles.totalValue}>
              {formatNumber(serviceLog.total_cost)} грн
            </span>

          </div>

          {/* Інформація про скидання інтервалу ТО */}
          <div className={styles.maintenanceRow}>

            <span className={styles.maintenanceLabel}>
              Інтервал ТО скинуто
            </span>

            <span
              className={`${styles.statusBadge} ${
                serviceLog.resets_maintenance_interval
                  ? styles.statusYes
                  : styles.statusNo
              }`}
            >
              {serviceLog.resets_maintenance_interval
                ? 'Так'
                : 'Ні'}
            </span>

          </div>

        </div>

        {/* Нижня частина модального вікна */}
        <div className={styles.footer}>

          <button
            type="button"
            className={styles.cancelButton}
            onClick={onClose}
          >
            Закрити
          </button>

          <button
            type="button"
            className={styles.editButton}
            onClick={onEdit}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m16 3 5 5L8 21H3v-5L16 3Z" />
              <path d="m13 6 5 5" />
            </svg>

            Редагувати
          </button>

        </div>

      </div>
    </div>
  );
};
