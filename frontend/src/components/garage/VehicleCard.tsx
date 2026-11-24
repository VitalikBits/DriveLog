import React, { useState, useEffect } from 'react';
import { Edit2, MoreVertical, Fuel, Gauge, Cpu, Star, Trash2, Zap, CarFront } from 'lucide-react';
import styles from './VehicleCard.module.css';
import {
  getCarImageInfoByUrl,
  type CarImage,
} from '../../services/carImageService';

interface VehicleCardProps {
  brand: string;
  model: string;
  year: number;
  fuelType: string;
  engineVolume: number;
  mileage: number;
  imageUrl?: string;
  isPrimary?: boolean;
  lastUpdated: string;
  onEdit?: () => void;
  onDelete?: () => void;
  onMakePrimary?: () => void;
}

const fuelLabels: Record<string, string> = {
  PETROL: 'Бензин',
  DIESEL: 'Дизель',
  LPG: 'Газ / Бензин',
  ELECTRIC: 'Електро',
  HYBRID: 'Гібрид',
};

const formatUpdatedDate = (value: string) => {
  const date = new Date(value);

  if (isNaN(date.getTime())) return value;

  return date.toLocaleString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const VehicleCard: React.FC<VehicleCardProps> = ({
  brand,
  model,
  year,
  fuelType,
  engineVolume,
  mileage,
  imageUrl,
  isPrimary = false,
  lastUpdated,
  onEdit,
  onDelete,
  onMakePrimary,
}) => {
  const [showMenu, setShowMenu] = useState(false);

  const [imageInfo, setImageInfo] = useState<CarImage | null>(null);

  useEffect(() => {
    let cancelled = false;

    setImageInfo(null);

    if (!imageUrl) {
      return;
    }

    const loadImageInfo = async () => {
      const info = await getCarImageInfoByUrl(
        imageUrl,
        brand,
        model,
        year
      );

      if (!cancelled) {
        setImageInfo(info);
      }
    };

    void loadImageInfo();

    return () => {
      cancelled = true;
    };
  }, [imageUrl, brand, model, year]);

  // Перевірка чи авто електричне
  const isElectric = ['ELECTRIC', 'EV', 'ЕЛЕКТРО'].includes(fuelType.toUpperCase());

  return (
    <div className={styles.card}>
      <div className={styles.imageSection}>
        <div className={styles.imageWrapper}>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={`${brand} ${model}`}
              className={styles.carImage}
            />
          ) : (
            <div className={styles.imagePlaceholder}>
              <CarFront size={36} color="#8B1E2D" />
            </div>
          )}
        </div>

        {imageInfo && (
          <div className={styles.imageAttribution}>
            Фото:{' '}
            <a
              href={imageInfo.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Переглянути оригінал фотографії"
            >
              {imageInfo.author}
            </a>
            {' · '}
            <a
              href={imageInfo.licenseUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Переглянути умови ліцензії"
            >
              {imageInfo.license}
            </a>
          </div>
        )}
      </div>

      <div className={styles.content}>
        <div className={styles.headerRow}>
          <div className={styles.titleGroup}>
            <h2 className={styles.title}>
              {brand} {model}
            </h2>
            <span className={styles.year}>{year}</span>
            {isPrimary && (
              <span className={styles.activeBadge}>
                <span className={styles.greenDot}></span> Основний
              </span>
            )}
          </div>

          <div className={styles.actions}>
            <button className={styles.actionBtn} onClick={onEdit} title="Редагувати">
              <Edit2 size={16} />
            </button>
            <div className={styles.menuContainer}>
              <button
                className={styles.actionBtn}
                onClick={() => setShowMenu(!showMenu)}
                title="Меню"
              >
                <MoreVertical size={18} />
              </button>

              {showMenu && (
                <div className={styles.dropdownMenu}>
                  <button
                    className={styles.menuItem}
                    onClick={() => {
                      onMakePrimary?.();
                      setShowMenu(false);
                    }}
                    disabled={isPrimary}
                  >
                    <Star
                      size={16}
                      className={isPrimary ? styles.starActiveIcon : ''}
                    />
                    <span>
                      {isPrimary ? 'Основне авто' : 'Зробити основним'}
                    </span>
                  </button>
                  <button
                    className={`${styles.menuItem} ${styles.danger}`}
                    onClick={() => {
                      onDelete?.();
                      setShowMenu(false);
                    }}
                  >
                    <Trash2 size={16} /> Видалити авто
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={styles.specsRow}>
          <div className={styles.specBadge}>
            <Fuel size={14} className={styles.specIcon} />
            <span>{fuelLabels[fuelType.toUpperCase()] || fuelType}</span>
          </div>
          <div className={styles.specBadge}>
            {isElectric ? <Zap size={14} className={styles.specIcon} /> : <Cpu size={14} className={styles.specIcon} />}
            <span>{engineVolume} {isElectric ? 'кВт·год' : 'л'}</span>
          </div>
          <div className={styles.specBadge}>
            <Gauge size={14} className={styles.specIcon} />
            <span>{mileage.toLocaleString()} км</span>
          </div>
        </div>

        <div className={styles.footerRow}>
          <span className={styles.updatedText}>
            Оновлено: {formatUpdatedDate(lastUpdated)}
          </span>
        </div>
      </div>
    </div>
  );
};