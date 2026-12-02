import {
  MapPin,
  Navigation,
  ChevronRight,
} from 'lucide-react';

import { PLACE_CATEGORIES } from './mapConfig';

import type { Place } from '../../types/places.types';

import styles from './PlaceCard.module.css';

// Вхідні параметри картки
interface PlaceCardProps {
  place: Place;
  isSelected: boolean;
  onSelect: (place: Place) => void;
  onDetails: (place: Place) => void;
}

// Форматування відстані
function formatDistance(distance: number): string {
  return `${distance.toLocaleString('uk-UA', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} км`;
}

// Картка автомобільного об'єкта
export default function PlaceCard({
  place,
  isSelected,
  onSelect,
  onDetails,
}: PlaceCardProps) {
  const config = PLACE_CATEGORIES[place.category];

  const CategoryIcon = config.icon;

  return (
    <article
      className={`${styles.card} ${
        isSelected ? styles.selected : ''
      }`}
    >
      {/* Основна інформація про об'єкт */}
      <button
        type="button"
        className={styles.main}
        aria-pressed={isSelected}
        aria-label={`Показати на карті: ${place.name}`}
        onClick={() => onSelect(place)}
      >
        {/* Іконка категорії */}
        <span
          className={styles.categoryIcon}
          style={{
            backgroundColor: config.background,
            color: config.color,
          }}
        >
          <CategoryIcon
            size={22}
            strokeWidth={2}
            aria-hidden="true"
          />
        </span>

        {/* Назва, категорія та адреса */}
        <span className={styles.content}>
          <span className={styles.name}>
            {place.name}
          </span>

          <span className={styles.category}>
            {config.label}
          </span>

          <span className={styles.address}>
            <MapPin size={14} aria-hidden="true" />

            <span>
              {place.address || 'Адресу не вказано'}
            </span>
          </span>
        </span>
      </button>

      {/* Нижня частина картки */}
      <div className={styles.footer}>
        <div
          className={styles.distance}
          title="Відстань від центру пошуку по прямій"
        >
          <Navigation
            size={15}
            aria-hidden="true"
          />

          <span>
            {formatDistance(place.distance_km)}
          </span>
        </div>

        {/* Відкриття детальної інформації */}
        <button
          type="button"
          className={styles.details}
          aria-label={`Детальніше про ${place.name}`}
          onClick={() => onDetails(place)}
        >
          Детальніше

          <ChevronRight
            size={16}
            aria-hidden="true"
          />
        </button>
      </div>
    </article>
  );
}