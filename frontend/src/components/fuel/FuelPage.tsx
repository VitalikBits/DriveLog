
import React, { useEffect, useState } from 'react';
import styles from './FuelPage.module.css';
import { AddRefuelModal } from './AddRefuelModal';
import type { RefuelData } from './AddRefuelModal';
import { fuelService } from '../../services/fuelService';
import type { FuelInput, FuelLog } from '../../types/fuel.types';

interface CarOption {
  id: string | number;
  brand?: string;
  model?: string;
  name?: string;
  fuelType?: string;
  fuel_type?: string;
  current_mileage?: number;
  currentMileage?: number;
  initial_mileage?: number;
}

interface FuelPageProps {
  cars: CarOption[];
  selectedCarId: string | null;
  setSelectedCarId: React.Dispatch<React.SetStateAction<string | null>>;
  onCarsUpdated: () => Promise<void>;
}


const formatMoney = (value: number) =>
  value.toLocaleString('uk-UA', {
    maximumFractionDigits: 2,
  });

const displayDate = (value: string) => {
  const parts = value.slice(0, 10).split('-');

  return parts.length === 3
    ? `${parts[2]}.${parts[1]}.${parts[0]}`
    : value;
};

const getCarName = (car: CarOption) =>
  car.name || `${car.brand || ''} ${car.model || ''}`.trim();

const fuelLabels: Record<string, string> = {
  PETROL: 'Бензин',
  DIESEL: 'Дизель',
  LPG: 'Газ / Бензин',
  ELECTRIC: 'Електро',
  HYBRID: 'Гібрид',
};


const getRecordWord = (count: number): string => {
  const lastTwo = count % 100;
  const lastOne = count % 10;

  if (lastTwo >= 11 && lastTwo <= 14) {
    return 'записів';
  }

  if (lastOne === 1) {
    return 'запис';
  }

  if (lastOne >= 2 && lastOne <= 4) {
    return 'записи';
  }

  return 'записів';
};


export const FuelPage: React.FC<FuelPageProps> = ({
  cars = [],
  selectedCarId,
  setSelectedCarId,
  onCarsUpdated,
}) => {
  const [refuelList, setRefuelList] = useState<FuelLog[]>([]);
  const [modalVehicleId, setModalVehicleId] = useState<string | null>(null);
  const [modalRefuelList, setModalRefuelList] = useState<FuelLog[]>([]);
  const [isModalHistoryLoading, setIsModalHistoryLoading] = useState(false);
  const [modalHistoryError, setModalHistoryError] = useState(false);
  const [loadedModalVehicleId, setLoadedModalVehicleId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('За весь час');

  const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);

  const currentYear = new Date().getFullYear();
  const [pickerYear, setPickerYear] = useState(currentYear);

  const monthNames = [
    'Січень', 'Лютий', 'Березень', 'Квітень',
    'Травень', 'Червень', 'Липень', 'Серпень',
    'Вересень', 'Жовтень', 'Листопад', 'Грудень'
  ];

  const yearsList = Array.from(
    new Set([
      currentYear,
      ...refuelList.map(log => Number(log.date.slice(0, 4)))
    ])
  ).sort((a, b) => b - a);
  const [isCarDropdownOpen, setIsCarDropdownOpen] =
    useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');


  const selectedCar = cars.find(
    c => String(c.id) === selectedCarId
  );

  const hasCars = cars.length > 0;

  const isElectric =
    (
      selectedCar?.fuel_type ||
      selectedCar?.fuelType ||
      ''
    ).toUpperCase() === 'ELECTRIC';

  const carDisplayName = selectedCar
    ? getCarName(selectedCar)
    : '';


  useEffect(() => {
    setSearchQuery('');
    setSelectedPeriod('За весь час');
    setIsPeriodDropdownOpen(false);
    setIsMonthPickerOpen(false);
    setIsYearDropdownOpen(false);
    setPickerYear(new Date().getFullYear());
  }, [selectedCarId]);

  useEffect(() => {
    if (!selectedCarId) {
      setRefuelList([]);
      return;
    }

    let cancelled = false;

    setRefuelList([]);
    setIsLoading(true);
    setError('');

    fuelService
      .getFuelLogs(selectedCarId)
      .then(data => {
        if (!cancelled) {
          setRefuelList(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(
            'Не вдалося завантажити історію заправок.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCarId]);



  useEffect(() => {
    if (!isModalOpen || !modalVehicleId) {
      setModalRefuelList([]);
      setLoadedModalVehicleId(null);
      setIsModalHistoryLoading(false);
      setModalHistoryError(false);
      return;
    }

    let cancelled = false;

    setModalRefuelList([]);
    setLoadedModalVehicleId(null);
    setIsModalHistoryLoading(true);
    setModalHistoryError(false);

    fuelService.getFuelLogs(modalVehicleId)
      .then(data => {
        if (!cancelled) {
          setModalRefuelList(data);
          setLoadedModalVehicleId(modalVehicleId);
        }
      })
      .catch(error => {
        if (!cancelled) {
          console.error('Помилка завантаження історії для форми:', error);
          setModalHistoryError(true);
          setLoadedModalVehicleId(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsModalHistoryLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isModalOpen, modalVehicleId]);


  const handleAddRefuel = async (form: RefuelData) => {
    // Отримуємо ID автомобіля, вибраного у формі
    const vehicleId = form.vehicleId;

    // Перевіряємо, чи цей автомобіль належить до списку користувача
    const targetCar = cars.find(
      car => String(car.id) === vehicleId
    );

    if (!targetCar) {
      throw new Error('Вибраний автомобіль не знайдено');
    }

    const [day, month, year] = form.date.split('.');

    const payload: FuelInput = {
      date: `${year}-${month}-${day}`,
      mileage: Number(form.mileage),
      liters: Number(form.volume),
      price_per_liter: Number(form.price),
      cost: Number(form.totalSum),
      is_full_tank: form.isFullTank,
      station: form.station,
      fuel_type: form.fuelType,
    };

    setError('');

    // Створюємо заправку для автомобіля, вибраного у формі
    await fuelService.addFuelLog(vehicleId, payload);

    // Оновлюємо інформацію про автомобілі, зокрема пробіг
    try {
      await onCarsUpdated();
    } catch (error) {
      console.error('Не вдалося оновити дані автомобілів:', error);
    }

    // Якщо вибрано інший автомобіль, перемикаємо сторінку на нього
    if (selectedCarId !== vehicleId) {
      setSelectedCarId(vehicleId);
      return;
    }

    // Якщо автомобіль той самий, оновлюємо його історію
    try {
      const updated = await fuelService.getFuelLogs(vehicleId);
      setRefuelList(updated);
    } catch (error) {
      console.error('Не вдалося оновити історію:', error);

      setError(
        'Заправку збережено, але історію не вдалося оновити. Оновіть сторінку.'
      );
    }
  };



  const now = new Date();

  const filteredRefuels = refuelList
    .filter(item => {
      const searchOk = (
        item.station || ''
      )
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase());

      const date = new Date(
        `${item.date.slice(0, 10)}T12:00:00`
      );

      if (Number.isNaN(date.getTime())) {
        return false;
      }

      let periodOk = true;

      if (selectedPeriod !== 'За весь час') {
        const [selectedMonth, selectedYear] = selectedPeriod.split(' ');
        const monthIndex = monthNames.indexOf(selectedMonth);

        periodOk =
          monthIndex !== -1 &&
          date.getMonth() === monthIndex &&
          date.getFullYear() === Number(selectedYear);
      }

      return searchOk && periodOk;
    })
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        b.mileage - a.mileage
    );

  const monthLogs = refuelList.filter(item => {
    const date = new Date(
      `${item.date.slice(0, 10)}T12:00:00`
    );

    return (
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth()
    );
  });

  const monthlyCost = monthLogs.reduce(
    (sum, log) => sum + Number(log.cost || 0),
    0
  );

  const totalLiters = refuelList.reduce(
    (sum, log) => sum + Number(log.liters || 0),
    0
  );

  const totalCost = refuelList.reduce(
    (sum, log) => sum + Number(log.cost || 0),
    0
  );

  const averagePrice =
    totalLiters > 0 ? totalCost / totalLiters : null;

  const consumptionValues = refuelList
    .map(log => log.consumption_l_per_100km)
    .filter(
      (value): value is number =>
        typeof value === 'number' &&
        Number.isFinite(value)
    );

  const averageConsumption =
    consumptionValues.length > 0
      ? consumptionValues.reduce(
        (sum, value) => sum + value,
        0
      ) / consumptionValues.length
      : null;

  const maxCurrentMileage = Math.max(
    Number(
      selectedCar?.current_mileage ??
      selectedCar?.currentMileage ??
      0
    ),
    ...refuelList.map(
      log => Number(log.mileage) || 0
    )
  );

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>
          {isElectric ? 'Зарядки' : 'Заправки'}
        </h1>

        <p className={styles.subtitle}>
          {isElectric
            ? 'Історія зарядок та аналітика витрат електроенергії'
            : 'Історія заправок та аналітика витрат пального'}
        </p>
      </div>

      <div className={styles.controlBar}>
        <div className={styles.selectWrapper}>
          <button
            type="button"
            className={styles.carSelectBtn}
            disabled={!hasCars}
            onClick={() =>
              setIsCarDropdownOpen(!isCarDropdownOpen)
            }
          >
            <span>
              {hasCars
                ? carDisplayName
                : 'Автомобілі відсутні'}
            </span>

            {hasCars && (
              <span className={styles.selectArrow} />
            )}
          </button>

          {isCarDropdownOpen && hasCars && (
            <div className={styles.dropdownMenu}>
              {cars.map(car => (
                <div
                  key={String(car.id)}
                  className={`${styles.dropdownItem} ${String(car.id) === selectedCarId
                    ? styles.dropdownItemActive
                    : ''
                    }`}
                  onClick={() => {
                    setSelectedCarId(String(car.id));
                    setIsCarDropdownOpen(false);
                  }}
                >
                  <span>{getCarName(car)}</span>

                  {String(car.id) === selectedCarId && (
                    <span className={styles.checkIcon}>
                      ✓
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          className={styles.addButton}
          disabled={!selectedCar}

          onClick={() => {
            if (!selectedCar) return;

            setModalVehicleId(String(selectedCar.id));
            setIsModalOpen(true);
          }}

        >
          {isElectric ? '+ Додати зарядку' : '+ Додати заправку'}
        </button>
      </div>


      {/* Три інформаційні плашки */}
      <div className={styles.statsGrid}>
        {/* Середня витрата */}
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            {isElectric ? '⚡' : '⛽'}
          </div>

          <div className={styles.statContent}>
            <span className={styles.statLabel}>
              Середня витрата
            </span>

            <span className={styles.statValue}>
              {averageConsumption === null
                ? '–'
                : averageConsumption.toFixed(1)}
            </span>

            <span className={styles.statSubtext}>
              {averageConsumption === null
                ? '–'
                : isElectric
                  ? 'кВт·год/100 км'
                  : 'л/100 км'}
            </span>
          </div>
        </div>

        {/* Витрати за місяць */}
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            ₴
          </div>

          <div className={styles.statContent}>
            <span className={styles.statLabel}>
              Витрати за місяць
            </span>

            <span className={styles.statValue}>
              {monthLogs.length
                ? `${formatMoney(monthlyCost)} грн`
                : '–'}
            </span>

            <span className={styles.statSubtext}>
              {monthLogs.length
                ? `${monthLogs.length} ${getRecordWord(monthLogs.length)}`
                : '–'}
            </span>
          </div>
        </div>

        {/* Середня ціна */}
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            %
          </div>

          <div className={styles.statContent}>
            <span className={styles.statLabel}>
              Середня ціна
            </span>

            <span className={styles.statValue}>
              {averagePrice === null
                ? '–'
                : `${formatMoney(averagePrice)} грн`}
            </span>

            <span className={styles.statSubtext}>
              {averagePrice === null
                ? '–'
                : isElectric
                  ? 'за кВт·год'
                  : 'за літр'}
            </span>
          </div>
        </div>
      </div>

      {/* Історія заправок */}
      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <h2 className={styles.tableTitle}>
            {isElectric ? 'Історія зарядок' : 'Історія заправок'}
          </h2>

          <div className={styles.filtersGroup}>
            <div className={styles.searchInputWrapper}>
              <span className={styles.searchIcon}>
                ⌕
              </span>

              <input
                type="text"
                placeholder={isElectric ? 'Пошук станції...' : 'Пошук АЗС...'}
                className={styles.searchInput}
                value={searchQuery}
                onChange={e =>
                  setSearchQuery(e.target.value)
                }
                disabled={
                  !selectedCar || !refuelList.length
                }
              />
            </div>


            {/* Компактний фільтр періоду */}
            <div
              className={styles.selectWrapper}
              style={{ position: 'relative' }}
            >
              <div
                className={styles.filterSelectBtn}
                onClick={() => {
                  setIsPeriodDropdownOpen(!isPeriodDropdownOpen);
                  setIsMonthPickerOpen(false);
                  setIsYearDropdownOpen(false);
                }}
              >
                <span>{selectedPeriod}</span>
                <span className={styles.selectArrow}></span>
              </div>

              {/* Меню першого рівня */}
              {isPeriodDropdownOpen && !isMonthPickerOpen && (
                <div className={styles.dropdownMenu}>
                  <div
                    className={`${styles.dropdownItem} ${selectedPeriod === 'За весь час'
                      ? styles.dropdownItemActive
                      : ''
                      }`}
                    onClick={() => {
                      setSelectedPeriod('За весь час');
                      setIsPeriodDropdownOpen(false);
                    }}
                  >
                    <span>За весь час</span>
                    {selectedPeriod === 'За весь час' && (
                      <span className={styles.checkIcon}>✓</span>
                    )}
                  </div>

                  <div
                    className={styles.dropdownItem}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMonthPickerOpen(true);
                    }}
                  >
                    <span>Вибрати місяць...</span>
                    <span style={{ fontSize: '10px', color: '#8c8585' }}>
                      ▶
                    </span>
                  </div>
                </div>
              )}

              {/* Картка вибору місяців та року */}
              {isPeriodDropdownOpen && isMonthPickerOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    right: 0,
                    width: '260px',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '16px',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
                    zIndex: 100,
                    padding: '14px',
                    boxSizing: 'border-box',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div
                    style={{
                      position: 'relative',
                      marginBottom: '12px',
                    }}
                  >
                    <div
                      style={{
                        height: '36px',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: 700,
                        color: '#1a1515',
                        backgroundColor: '#f8f9fa',
                        border: '1px solid #e2e8f0',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                      }}
                      onClick={() =>
                        setIsYearDropdownOpen(!isYearDropdownOpen)
                      }
                    >
                      <span>{pickerYear}</span>
                      <span
                        className={styles.selectArrow}
                        style={{
                          transform: isYearDropdownOpen
                            ? 'rotate(180deg)'
                            : 'none',
                        }}
                      ></span>
                    </div>

                    {isYearDropdownOpen && (
                      <div
                        className={styles.dropdownMenu}
                        style={{
                          position: 'absolute',
                          top: 'calc(100% + 4px)',
                          left: 0,
                          right: 0,
                          zIndex: 110,
                          maxHeight: '160px',
                          overflowY: 'auto',
                        }}
                      >
                        {yearsList.map((y) => (
                          <div
                            key={y}
                            className={`${styles.dropdownItem} ${pickerYear === y
                              ? styles.dropdownItemActive
                              : ''
                              }`}
                            onClick={() => {
                              setPickerYear(y);
                              setIsYearDropdownOpen(false);
                            }}
                          >
                            <span>{y}</span>
                            {pickerYear === y && (
                              <span className={styles.checkIcon}>✓</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: '6px',
                    }}
                  >
                    {monthNames.map((mName) => {
                      const formattedCheck = `${mName} ${pickerYear}`;
                      const isSelected =
                        selectedPeriod === formattedCheck;

                      return (
                        <div
                          key={mName}
                          style={{
                            height: '32px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '12px',
                            fontWeight: isSelected ? 700 : 500,
                            borderRadius: '8px',
                            cursor: 'pointer',
                            backgroundColor: isSelected
                              ? '#8b1a2b'
                              : '#f8f9fa',
                            color: isSelected
                              ? '#ffffff'
                              : '#212529',
                            transition: 'all 0.15s ease',
                          }}
                          onClick={() => {
                            setSelectedPeriod(formattedCheck);
                            setIsPeriodDropdownOpen(false);
                            setIsMonthPickerOpen(false);
                            setIsYearDropdownOpen(false);
                          }}
                        >
                          {mName}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            style={{ color: '#9b1c31' }}
          >
            {error}
          </p>
        )}

        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Дата</th>
                <th>{isElectric ? 'Зарядна станція' : 'АЗС'}</th>
                <th>{isElectric ? 'Тип зарядки' : 'Тип пального'}</th>
                <th>{isElectric ? 'Енергія, кВт·год' : "Об'єм, л"}</th>
                <th>{isElectric ? 'Ціна / кВт·год' : 'Ціна / л'}</th>
                <th>Сума</th>
                <th>Пробіг</th>
              </tr>
            </thead>

            <tbody>
              {!selectedCar ||
                isLoading ||
                !refuelList.length ||
                !filteredRefuels.length ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      textAlign: 'center',
                      color: '#8c8585',
                      padding: '42px 16px',
                    }}
                  >
                    {!selectedCar
                      ? 'Спочатку додайте автомобіль у гаражі, щоб переглядати історію заправок.'
                      : isLoading
                        ? 'Завантаження історії...'
                        : !refuelList.length
                          ? (isElectric
                            ? 'Зарядок ще немає. Додайте першу зарядку!'
                            : 'Заправок ще немає. Додайте першу заправку!')
                          : 'Записи за вказаними фільтрами не знайдені'}
                  </td>
                </tr>
              ) : (
                filteredRefuels.map(log => (
                  <tr key={log.id}>
                    <td className={styles.boldText}>
                      {displayDate(log.date)}
                    </td>

                    <td>
                      {log.station || '–'}
                    </td>

                    <td>
                      {fuelLabels[log.fuel_type || ''] ||
                        log.fuel_type ||
                        '–'}
                    </td>

                    <td>
                      {formatMoney(
                        Number(log.liters)
                      )}
                    </td>

                    <td>
                      {log.price_per_liter == null
                        ? '–'
                        : `${formatMoney(
                          Number(log.price_per_liter)
                        )} грн`}
                    </td>

                    <td>
                      {formatMoney(
                        Number(log.cost)
                      )} грн
                    </td>

                    <td>
                      {Number(
                        log.mileage
                      ).toLocaleString('uk-UA')} км
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedCar && (
        <AddRefuelModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onAddRefuel={handleAddRefuel}
          onVehicleChange={setModalVehicleId}
          isHistoryLoading={isModalHistoryLoading}
          historyLoadError={modalHistoryError}
          maxCurrentMileage={maxCurrentMileage}
          initialCarName={carDisplayName}
          cars={cars}
          historyVehicleId={loadedModalVehicleId}

          refuelList={modalRefuelList.map(log => ({
            vehicleId: String(modalVehicleId),
            date: displayDate(log.date),
            station: log.station || '',
            fuelType: log.fuel_type || '',
            volume: String(log.liters),
            price: String(log.price_per_liter ?? ''),
            totalSum: String(log.cost),
            mileage: String(log.mileage),
            isFullTank: log.is_full_tank,
          }))}

        />
      )}
    </div>
  );
};
