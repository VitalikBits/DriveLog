import { Wallet, Fuel, Wrench, Gauge, Zap } from 'lucide-react';
import type { Analytics } from '../../types/analytics.types';
import type { FuelType } from '../../types/vehicle.types';
import styles from './ReportsStats.module.css';

interface ReportsStatsProps {
  analytics: Analytics | null;
  fuelType?: FuelType;
  averageConsumption: number | null;
  isLoading?: boolean;
  hasError?: boolean;
}

// Форматування грошових сум
const formatMoney = (value: number): string => {
  return `${value.toLocaleString('uk-UA', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} грн`;
};

// Форматування відсотків
const formatPercentage = (
  value: number,
  total: number
): string => {
  const percentage = total > 0 ? (value / total) * 100 : 0;

  return `${percentage.toLocaleString('uk-UA', {
    maximumFractionDigits: 1,
  })}% усіх витрат`;
};

export const ReportsStats = ({
  analytics,
  fuelType,
  averageConsumption,
  isLoading = false,
  hasError = false,
}: ReportsStatsProps) => {
  const isElectric = fuelType === 'ELECTRIC';

  // Основні показники аналітики
  const totalCost = analytics?.total_cost ?? 0;
  const fuelCost = analytics?.fuel_cost ?? 0;

  // Загальні витрати на обслуговування
  const serviceCost =
    (analytics?.service_cost ?? 0) +
    (analytics?.parts_cost ?? 0);

  const costPerKm = analytics?.cost_per_km ?? null;

  // Форматування вартості одного кілометра
  const costPerKmText =
    costPerKm !== null
      ? `${costPerKm.toLocaleString('uk-UA', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} грн/км`
      : '—';

  // Форматування середньої витрати пального або енергії
  const consumptionText =
    averageConsumption !== null
      ? `Середня витрата: ${averageConsumption.toLocaleString(
          'uk-UA',
          {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          }
        )} ${isElectric ? 'кВт·год' : 'л'}/100 км`
      : 'Недостатньо даних про витрату';

  // Дані для статистичних карток
  const cards = [
    {
      id: 'total',
      icon: Wallet,
      label: 'Загальні витрати',
      value: formatMoney(totalCost),
      subtitle: 'За вибраний період',
    },
    {
      id: 'fuel',
      icon: isElectric ? Zap : Fuel,
      label: isElectric
        ? 'Витрати на заряджання'
        : 'Витрати на пальне',
      value: formatMoney(fuelCost),
      subtitle: formatPercentage(fuelCost, totalCost),
    },
    {
      id: 'service',
      icon: Wrench,
      label: 'Витрати на сервіс',
      value: formatMoney(serviceCost),
      subtitle: formatPercentage(serviceCost, totalCost),
    },
    {
      id: 'cost-per-km',
      icon: Gauge,
      label: 'Вартість 1 км',
      value: costPerKmText,
      subtitle: consumptionText,
    },
  ];

  return (
    <div
      className={styles.statsGrid}
      aria-busy={isLoading}
    >
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div key={card.id} className={styles.statCard}>
            <div className={styles.iconWrapper}>
              <Icon size={24} strokeWidth={1.7} />
            </div>

            <div className={styles.statContent}>
              <span className={styles.statLabel}>
                {card.label}
              </span>

              <span className={styles.statValue}>
                {isLoading || hasError ? '—' : card.value}
              </span>

              <span className={styles.statSubtitle}>
                {isLoading
                  ? 'Завантаження...'
                  : hasError
                    ? 'Не вдалося отримати дані'
                    : card.subtitle}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};