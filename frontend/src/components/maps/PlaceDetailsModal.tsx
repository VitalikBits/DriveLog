import { useEffect, useRef } from 'react';

import {
  X,
  MapPin,
  Navigation,
  Phone,
  Map,
} from 'lucide-react';

import { PLACE_CATEGORIES } from './mapConfig';

import type { Place } from '../../types/places.types';

import styles from './PlaceDetailsModal.module.css';

// Вхідні параметри модального вікна
interface PlaceDetailsModalProps {
  place: Place;
  onClose: () => void;
  onShowOnMap: (place: Place) => void;
}

// Модальне вікно детальної інформації
export default function PlaceDetailsModal({
  place,
  onClose,
  onShowOnMap,
}: PlaceDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const config = PLACE_CATEGORIES[place.category];

  const CategoryIcon = config.icon;

  // Формування списку контактних телефонів
  const phoneNumbers = Array.from(
    new Set(
      (place.phone ?? '')
        .split(/[;,\n]+/)
        .map((phone) => phone.trim())
        .filter(Boolean)
    )
  );

  // Форматування відстані
  const distance = place.distance_km.toLocaleString(
    'uk-UA',
    {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }
  );

  // Встановлення фокуса при відкритті
  useEffect(() => {
    const dialog = dialogRef.current;

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    dialog?.focus();

    return () => {
      previousFocus?.focus();
    };
  }, []);

  return (
    <div
      className={styles.overlay}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <dialog
        ref={dialogRef}
        open
        tabIndex={-1}
        className={styles.modal}
        aria-labelledby="place-details-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            onClose();
          }
        }}
      >
        {/* Кнопка закриття */}
        <button
          type="button"
          className={styles.close}
          aria-label="Закрити детальну інформацію"
          onClick={onClose}
        >
          <X size={22} aria-hidden="true" />
        </button>

        {/* Заголовок та категорія об'єкта */}
        <div className={styles.header}>
          <div
            className={styles.categoryIcon}
            style={{
              backgroundColor: config.background,
              color: config.color,
            }}
          >
            <CategoryIcon
              size={28}
              strokeWidth={2}
              aria-hidden="true"
            />
          </div>

          <div className={styles.heading}>
            <h2 id="place-details-title">
              {place.name}
            </h2>

            <p>{config.fullLabel}</p>
          </div>
        </div>

        {/* Детальна інформація */}
        <div className={styles.info}>
          {/* Адреса */}
          <div className={styles.infoRow}>
            <MapPin
              size={21}
              aria-hidden="true"
            />

            <div className={styles.infoText}>
              <span className={styles.label}>
                Адреса
              </span>

              <span className={styles.value}>
                {place.address || 'Адресу не вказано'}
              </span>
            </div>
          </div>

          {/* Відстань від центру пошуку */}
          <div className={styles.infoRow}>
            <Navigation
              size={21}
              aria-hidden="true"
            />

            <div className={styles.infoText}>
              <span className={styles.label}>
                Відстань від центру пошуку
              </span>

              <span className={styles.distance}>
                {distance} км
              </span>

              <span className={styles.hint}>
                По прямій
              </span>
            </div>
          </div>

          {/* Контактні телефони */}
          <div className={styles.infoRow}>
            <Phone size={21} aria-hidden="true" />

            <div className={styles.infoText}>
              <span className={styles.label}>
                {phoneNumbers.length > 1
                  ? 'Телефони'
                  : 'Телефон'}
              </span>

              {phoneNumbers.length > 0 ? (
                <div className={styles.phoneList}>
                  {phoneNumbers.map((phone) => (
                    <a
                      key={phone}
                      className={styles.phoneLink}
                      href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                    >
                      {phone}
                    </a>
                  ))}
                </div>
              ) : (
                <span className={styles.value}>
                  Не вказано
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Кнопки керування */}
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.primary}
            onClick={() => onShowOnMap(place)}
          >
            <Map size={18} aria-hidden="true" />

            Показати на карті
          </button>

          <button
            type="button"
            className={styles.secondary}
            onClick={onClose}
          >
            Закрити
          </button>
        </div>
      </dialog>
    </div>
  );
}