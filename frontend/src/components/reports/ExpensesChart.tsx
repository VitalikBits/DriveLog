import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

import {
  ChartNoAxesColumn,
  CarFront,
  SearchX,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react';

import styles from './ExpensesChart.module.css';

// Структура одного елемента графіка
export interface ExpenseChartPoint {
  label: string;
  fuel: number;
  service: number;
}

interface ExpensesChartProps {
  data: ExpenseChartPoint[];
  isElectric?: boolean;
  hasCar: boolean;
  isFiltered?: boolean;
  isLoading?: boolean;
  hasError?: boolean;
}

// Форматування значень вертикальної осі
const formatAxisValue = (value: number): string => {
  if (value >= 1000) {
    return `${(value / 1000).toLocaleString('uk-UA', {
      maximumFractionDigits: 1,
    })} тис.`;
  }

  return value.toLocaleString('uk-UA');
};

// Форматування грошових сум
const formatMoney = (value: number): string => {
  return `${value.toLocaleString('uk-UA', {
    maximumFractionDigits: 2,
  })} грн`;
};

export const ExpensesChart = ({
  data,
  isElectric = false,
  hasCar,
  isFiltered = false,
  isLoading = false,
  hasError = false,
}: ExpensesChartProps) => {
  const fuelLabel = isElectric ? 'Заряджання' : 'Пальне';

  // Визначаємо поточний стан графіка
  const emptyState = !hasCar
    ? {
      icon: CarFront,
      title: 'Автомобілів ще немає',
      description:
        'Спочатку додайте автомобіль у гаражі, щоб переглядати аналітику витрат',
    }
    : isLoading
      ? {
        icon: LoaderCircle,
        title: 'Завантаження даних...',
        description: 'Отримуємо аналітику витрат автомобіля',
      }
      : hasError
        ? {
          icon: AlertCircle,
          title: 'Не вдалося завантажити дані',
          description: 'Спробуйте оновити сторінку пізніше',
        }
        : data.length === 0
          ? isFiltered
            ? {
              icon: SearchX,
              title: 'За вибраний період даних немає',
              description:
                'Спробуйте вибрати інший період, щоб переглянути аналітику витрат',
            }
            : {
              icon: ChartNoAxesColumn,
              title: 'Даних для графіка ще немає',
              description:
                'Додайте заправки або записи ТО, щоб переглядати динаміку витрат',
            }
          : null;

  return (
    <section
      className={styles.chartCard}
      aria-busy={isLoading}
      aria-label="Динаміка витрат автомобіля"
    >
      <h2 className={styles.chartTitle}>
        Динаміка витрат
      </h2>

      {/* Легенда графіка */}
      <div className={styles.legend}>
        <div className={styles.legendItem}>
          <span
            className={`${styles.legendMarker} ${styles.fuelMarker}`}
          />
          <span>{fuelLabel}</span>
        </div>

        <div className={styles.legendItem}>
          <span
            className={`${styles.legendMarker} ${styles.serviceMarker}`}
          />
          <span>Сервіс</span>
        </div>
      </div>

      {emptyState ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            <emptyState.icon
              size={32}
              strokeWidth={1.5}
              className={
                isLoading && hasCar
                  ? styles.spinner
                  : undefined
              }
            />
          </div>

          <h3 className={styles.emptyTitle}>
            {emptyState.title}
          </h3>

          <p className={styles.emptyDescription}>
            {emptyState.description}
          </p>
        </div>
      ) : (
        <div className={styles.chartScroll}>
          <div
            className={styles.chartContainer}
            style={{
              minWidth: Math.max(280, data.length * 52),
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.map((point) => ({
                  ...point,
                  fuel: point.fuel === 0 ? null : point.fuel,
                  service: point.service === 0 ? null : point.service,
                }))}
                margin={{
                  top: 12,
                  right: 12,
                  left: 0,
                  bottom: 8,
                }}
                barGap={5}
                barCategoryGap="30%"
              >
                {/* Горизонтальні лінії сітки */}
                <CartesianGrid
                  stroke="#e5e7eb"
                  strokeDasharray="4 4"
                  vertical={false}
                />

                {/* Горизонтальна вісь */}
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: '#6b7280',
                    fontSize: 12,
                  }}
                  tickMargin={12}
                  interval={0}
                />

                {/* Вертикальна вісь */}
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: '#6b7280',
                    fontSize: 12,
                  }}
                  tickFormatter={formatAxisValue}
                  width={80}
                  domain={[0, 'auto']}
                />

                {/* Інтерактивна підказка */}
                <Tooltip
                  cursor={{ fill: '#f3f4f6' }}
                  formatter={(value) =>
                    formatMoney(Number(value ?? 0))
                  }
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '10px',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
                    fontSize: '13px',
                  }}
                  labelStyle={{
                    color: '#351019',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                  itemStyle={{
                    color: '#351019',
                    fontWeight: 500,
                  }}
                />

                {/* Витрати на пальне або заряджання */}
                <Bar
                  dataKey="fuel"
                  name={fuelLabel}
                  fill="#94132f"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                  animationDuration={400}
                />

                {/* Витрати на обслуговування */}
                <Bar
                  dataKey="service"
                  name="Сервіс"
                  fill="#d98b9c"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                  animationDuration={400}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  );
};