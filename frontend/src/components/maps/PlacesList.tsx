import { useEffect, useRef } from 'react';

import {
  Search,
  LoaderCircle,
  MapPinOff,
  MapPin,
  LocateOff,
  AlertCircle,
  X,
} from 'lucide-react';

import PlaceCard from './PlaceCard';

import type { Place } from '../../types/places.types';
import styles from './PlacesList.module.css';

// Вхідні параметри списку об'єктів
interface PlacesListProps {
  places: Place[];
  searchQuery: string;
  selectedPlaceId: string | null;
  hasLocation: boolean;
  isLocating: boolean;
  isLoading: boolean;
  locationError: string | null;
  error: string | null;
  onSearchChange: (query: string) => void;
  onPlaceSelect: (place: Place) => void;
  onPlaceDetails: (place: Place) => void;
  onRetry: () => void;
  onEnterAddress: () => void;
}

// Список знайдених автомобільних об'єктів
export default function PlacesList({
  places,
  searchQuery,
  selectedPlaceId,
  hasLocation,
  isLocating,
  isLoading,
  locationError,
  error,
  onSearchChange,
  onPlaceSelect,
  onPlaceDetails,
  onRetry,
  onEnterAddress,
}: PlacesListProps) {
  // Посилання на прокручуваний контейнер списку
  const contentRef = useRef<HTMLDivElement>(null);

  // Посилання на вибрану картку
  const selectedCardRef = useRef<HTMLDivElement>(null);

  // Автоматичне прокручування до вибраного об'єкта
  useEffect(() => {
    if (!selectedPlaceId) {
      return;
    }

    const container = contentRef.current;
    const card = selectedCardRef.current;

    if (!container || !card) {
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();

    // Перевірка, чи картка повністю видима
    const isFullyVisible =
      cardRect.top >= containerRect.top &&
      cardRect.bottom <= containerRect.bottom;

    if (isFullyVisible) {
      return;
    }

    // Прокручування картки до середини списку
    const targetScroll =
      container.scrollTop +
      cardRect.top -
      containerRect.top -
      (container.clientHeight - cardRect.height) / 2;

    container.scrollTo({
      top: Math.max(0, targetScroll),
      behavior: 'smooth',
    });
  }, [selectedPlaceId]);

  // Відображення вмісту залежно від поточного стану
  function renderContent() {
    // Визначення геолокації
    if (isLocating && !hasLocation) {
      return (
        <div className={styles.state} role="status">
          <LoaderCircle
            size={28}
            className={styles.spinner}
            aria-hidden="true"
          />

          <h3>Визначення геолокації</h3>

          <p>
            Визначаємо ваше поточне
            місцеперебування...
          </p>
        </div>
      );
    }

    // Геолокація недоступна
    if (!hasLocation && locationError) {
      return (
        <div className={styles.state} role="status">
          <div className={`${styles.iconBadge} ${styles.warningBadge}`}>
            <LocateOff
              size={26}
              aria-hidden="true"
            />
          </div>

          <h3>Геолокація недоступна</h3>

          <p>
            Дозвольте доступ до геолокації
            або введіть адресу вручну.
          </p>

          <button
            type="button"
            className={styles.stateButton}
            onClick={onEnterAddress}
          >
            Ввести адресу
          </button>
        </div>
      );
    }

    // Центр пошуку ще не визначено
    if (!hasLocation) {
      return (
        <div className={styles.state}>
          <div className={`${styles.iconBadge} ${styles.primaryBadge}`}>
            <MapPin
              size={26}
              aria-hidden="true"
            />
          </div>

          <h3>Оберіть місцеперебування</h3>

          <p>
            Введіть адресу або скористайтеся
            поточною геолокацією для пошуку
            автомобільних об'єктів.
          </p>

          <button
            type="button"
            className={styles.stateButton}
            onClick={onEnterAddress}
          >
            Ввести адресу
          </button>
        </div>
      );
    }

    // Завантаження автомобільних об'єктів
    if (isLoading) {
      return (
        <div className={styles.state} role="status">
          <LoaderCircle
            size={28}
            className={styles.spinner}
            aria-hidden="true"
          />

          <h3>Завантаження об'єктів</h3>

          <p>
            Шукаємо автомобільні об'єкти
            поблизу...
          </p>
        </div>
      );
    }

    // Помилка завантаження
    if (error) {
      return (
        <div className={styles.state} role="alert">
          <div className={`${styles.iconBadge} ${styles.errorBadge}`}>
            <AlertCircle
              size={26}
              aria-hidden="true"
            />
          </div>

          <h3>
            Не вдалося завантажити об'єкти
          </h3>

          <p>{error}</p>

          <button
            type="button"
            className={styles.stateButton}
            onClick={onRetry}
          >
            Повторити спробу
          </button>
        </div>
      );
    }

    // Відсутність результатів
    if (places.length === 0) {
      const hasSearch = searchQuery.trim().length > 0;

      return (
        <div className={styles.state} role="status">
          <div className={`${styles.iconBadge} ${styles.primaryBadge}`}>
            <MapPinOff
              size={26}
              aria-hidden="true"
            />
          </div>

          <h3>Об'єктів не знайдено</h3>

          <p>
            {hasSearch
              ? 'Спробуйте змінити пошуковий запит.'
              : 'Спробуйте збільшити радіус або змінити категорію.'}
          </p>

          {hasSearch && (
            <button
              type="button"
              className={styles.stateButton}
              onClick={() => onSearchChange('')}
            >
              Очистити пошук
            </button>
          )}
        </div>
      );
    }

    // Відображення знайдених об'єктів
    return (
      <div className={styles.cards}>
        {places.map((place) => (
          <div
            key={place.id}
            ref={
              place.id === selectedPlaceId
                ? selectedCardRef
                : null
            }
          >
            <PlaceCard
              place={place}
              isSelected={place.id === selectedPlaceId}
              onSelect={onPlaceSelect}
              onDetails={onPlaceDetails}
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <section
      className={styles.list}
      aria-label="Знайдені автомобільні об'єкти"
      aria-busy={isLoading || isLocating}
    >
      {/* Заголовок та кількість результатів */}
      <div className={styles.header}>
        <h2>Знайдені об'єкти</h2>

        <span className={styles.count}>
          {isLoading || error || !hasLocation
            ? '—'
            : places.length}
        </span>
      </div>

      {/* Пошук за назвою об'єкта */}
      <div className={styles.search}>
        <Search size={18} aria-hidden="true" />

        <input
          type="text"
          placeholder="Пошук за назвою..."
          aria-label="Пошук об'єкта за назвою"
          value={searchQuery}
          maxLength={80}
          disabled={!hasLocation}
          onChange={(event) =>
            onSearchChange(event.target.value)
          }
        />

        {searchQuery && (
          <button
            type="button"
            className={styles.clearButton}
            aria-label="Очистити пошук"
            onClick={() => onSearchChange('')}
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Основний вміст списку */}
      <div
        className={styles.content}
        ref={contentRef}
      >
        {renderContent()}
      </div>
    </section>
  );
}