import React, { useState } from 'react';
import { Edit2, MoreVertical, Fuel, Gauge, Cpu, Star, Trash2, Zap } from 'lucide-react';
import styles from './VehicleCard.module.css';

interface VehicleCardProps {
  brand: string;
  model: string;
  year: number;
  fuelType: string;
  engineVolume: number;
  mileage: number;
  imageUrl?: string;
  isActive?: boolean;
  lastUpdated: string;
  onEdit?: () => void;
  onDelete?: () => void;
  onMakePrimary?: () => void;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({
  brand,
  model,
  year,
  fuelType,
  engineVolume,
  mileage,
  imageUrl,
  isActive = false,
  lastUpdated,
  onEdit,
  onDelete,
  onMakePrimary,
}) => {
  const [showMenu, setShowMenu] = useState(false);

  // Перевірка чи авто електричне
  const isElectric = fuelType.toLowerCase().includes('електро') || fuelType.toLowerCase().includes('ev');

  return (
    <div className={styles.card}>
      <div className={styles.imageWrapper}>
        {imageUrl ? (
          <img src={imageUrl} alt={`${brand} ${model}`} className={styles.carImage} />
        ) : (
          <div className={styles.imagePlaceholder}>🚗</div>
        )}
      </div>

      <div className={styles.content}>
        <div className={styles.headerRow}>
          <div className={styles.titleGroup}>
            <h2 className={styles.title}>
              {brand} {model}
            </h2>
            <span className={styles.year}>{year}</span>
            {isActive && (
              <span className={styles.activeBadge}>
                <span className={styles.greenDot}></span> Активне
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
                    disabled={isActive}
                  >
                    <Star size={16} className={isActive ? styles.starActiveIcon : ''} />
                    <span>{isActive ? 'Основне авто' : 'Зробити основним'}</span>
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
            <span>{fuelType}</span>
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
          <span className={styles.updatedText}>Оновлено: {lastUpdated}</span>
        </div>
      </div>
    </div>
  );
};