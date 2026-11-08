import React, { useState } from 'react';
import styles from './FuelPage.module.css';
import { AddRefuelModal } from './AddRefuelModal';
import type { RefuelData } from './AddRefuelModal';

interface CarOption {
  id: number;
  brand?: string;
  model?: string;
  name?: string;
  fuelType?: string;
  fuel_type?: string;
}

interface FuelPageProps {
  cars: CarOption[];
}

export const FuelPage: React.FC<FuelPageProps> = ({ cars = [] }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPeriod, _setSelectedPeriod] = useState('За весь час');

  const [selectedCarId, setSelectedCarId] = useState<number>(cars.length > 0 ? cars[0].id : 0);
  const selectedCar = cars.find(c => c.id === selectedCarId) || cars[0];

  const [isCarDropdownOpen, setIsCarDropdownOpen] = useState(false);
  const [_isPeriodDropdownOpen, _setIsPeriodDropdownOpen] = useState(false);
  const [_isMonthPickerOpen, _setIsMonthPickerOpen] = useState(false);
  const [_isYearDropdownOpen, _setIsYearDropdownOpen] = useState(false);

  const currentYear = new Date().getFullYear();
  const [_pickerYear, _setPickerYear] = useState(currentYear);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const rawFuelType = selectedCar ? (selectedCar.fuelType || selectedCar.fuel_type || '') : '';
  const isElectric = rawFuelType.toLowerCase().includes('електро') || rawFuelType.toLowerCase().includes('ev') || rawFuelType === 'ELECTRIC';
  const carDisplayName = selectedCar ? (selectedCar.name || `${selectedCar.brand || ''} ${selectedCar.model || ''}`.trim()) : '';

  const monthNamesGenitive = [
    "у січні", "у лютому", "у березні", "у квітні", 
    "у травні", "у червні", "у липні", "у серпні", 
    "у вересні", "у жовтні", "у листопаді", "у грудні"
  ];
  const currentMonthName = monthNamesGenitive[new Date().getMonth()];

  const monthNamesRegistry = [
    'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
    'Липень', 'Серпень', 'Вересень', 'Грудень'
  ];

  // Початково списки заправок порожні
  const [refuelList, setRefuelList] = useState<RefuelData[]>([]);

  const parseDateStr = (str: string) => {
    const parts = str.split('.');
    if (parts.length !== 3) return new Date(0);
    return new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
  };

  const handleAddRefuel = (newRefuel: RefuelData) => {
    const updated = [newRefuel, ...refuelList].sort(
      (a, b) => parseDateStr(b.date).getTime() - parseDateStr(a.date).getTime()
    );
    setRefuelList(updated);
  };

  const maxCurrentMileage = refuelList.reduce((max, item) => {
    const num = parseFloat(item.mileage.replace(/\s/g, '')) || 0;
    return num > max ? num : max;
  }, 0);

  const filteredRefuels = refuelList.filter((item) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch = query === '' || item.station.toLowerCase().includes(query);

    let matchesPeriod = true;
    const [, month, year] = item.date.split('.');

    if (selectedPeriod !== 'За весь час') {
      const [selMonthName, selYear] = selectedPeriod.split(' ');
      const selMonthIdx = monthNamesRegistry.indexOf(selMonthName) + 1;
      const formattedSelMonth = String(selMonthIdx).padStart(2, '0');

      matchesPeriod = month === formattedSelMonth && year === selYear;
    }

    return matchesSearch && matchesPeriod;
  });

  const hasCars = cars.length > 0;
  const hasRefuels = refuelList.length > 0;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>{isElectric ? 'Зарядки' : 'Заправки'}</h1>
        <p className={styles.subtitle}>
          {isElectric 
            ? 'Історія зарядок та аналітика витрат електроенергії' 
            : 'Історія заправок та аналітика витрат пального'}
        </p>
      </div>

      <div className={styles.controlBar}>
        <div className={styles.selectWrapper}>
          <div
            className={styles.carSelectBtn}
            onClick={() => hasCars && setIsCarDropdownOpen(!isCarDropdownOpen)}
            style={{ opacity: hasCars ? 1 : 0.7, cursor: hasCars ? 'pointer' : 'default' }}
          >
            <span>{hasCars ? carDisplayName : 'Автомобілі відсутні'}</span>
            {hasCars && <span className={styles.selectArrow}></span>}
          </div>

          {isCarDropdownOpen && hasCars && (
            <div className={styles.dropdownMenu}>
              {cars.map((car) => {
                const name = car.name || `${car.brand || ''} ${car.model || ''}`.trim();
                const isActive = car.id === selectedCarId;
                return (
                  <div
                    key={car.id}
                    className={`${styles.dropdownItem} ${isActive ? styles.dropdownItemActive : ''}`}
                    onClick={() => {
                      setSelectedCarId(car.id);
                      setIsCarDropdownOpen(false);
                    }}
                  >
                    <span>{name}</span>
                    {isActive && <span className={styles.checkIcon}>✓</span>}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button 
          className={styles.addButton}
          onClick={() => hasCars && setIsModalOpen(true)}
          disabled={!hasCars}
          style={{ opacity: hasCars ? 1 : 0.5, cursor: hasCars ? 'pointer' : 'not-allowed' }}
        >
          {isElectric ? '+ Додати зарядку' : '+ Додати заправку'}
        </button>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>{isElectric ? '⚡' : '⛽'}</div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Середня витрата</span>
            <span className={styles.statValue}>
              {hasCars && hasRefuels ? (isElectric ? '16.5 кВт·год / 100 км' : '7.8 л / 100 км') : '—'}
            </span>
            <span className={styles.statSubtext}>
              {hasCars && hasRefuels ? (isElectric ? 'За останні 5 зарядок' : 'За останні 5 заправок') : 'Немає даних'}
            </span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>💲</div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Витрати {currentMonthName}</span>
            <span className={styles.statValue}>
              {hasCars && hasRefuels ? '4 850 грн' : '—'}
            </span>
            <span className={styles.statSubtext}>
              {hasCars && hasRefuels ? (isElectric ? 'Всього 140 кВт·год' : 'Всього 90 л пального') : 'Немає даних'}
            </span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>%</div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Середня ціна</span>
            <span className={styles.statValue}>
              {hasCars && hasRefuels ? (isElectric ? '14.50 грн / кВт·год' : '54.50 грн / л') : '—'}
            </span>
            <span className={styles.statSubtext}>
              {hasCars && hasRefuels ? (isElectric ? 'Остання зарядка' : 'Остання заправка') : 'Немає даних'}
            </span>
          </div>
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <h2 className={styles.tableTitle}>
            {isElectric ? 'Історія зарядок' : 'Історія заправок'}
          </h2>

          <div className={styles.filtersGroup}>
            <div className={styles.searchInputWrapper}>
              <span className={styles.searchIcon}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
              </span>
              <input
                type="text"
                placeholder={isElectric ? "Пошук станцій..." : "Пошук АЗС..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
                disabled={!hasCars || !hasRefuels}
              />
            </div>
          </div>
        </div>

        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.colDate}>Дата</th>
                <th className={styles.colStation}>{isElectric ? 'Зарядна станція' : 'АЗС'}</th>
                <th className={styles.colType}>{isElectric ? 'Тип зарядки' : 'Тип пального'}</th>
                <th className={styles.colVolume}>{isElectric ? "Об'єм, кВт·год" : "Об'єм, л"}</th>
                <th className={styles.colPrice}>{isElectric ? 'Ціна / кВт·год' : 'Ціна / л'}</th>
                <th className={styles.colSum}>Сума</th>
                <th className={styles.colMileage}>Пробіг</th>
              </tr>
            </thead>
            <tbody>
              {!hasCars ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#8c8585', padding: '32px' }}>
                    Спочатку додайте автомобіль у гаражі, щоб переглядати історію заправок.
                  </td>
                </tr>
              ) : !hasRefuels ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#8c8585', padding: '32px' }}>
                    {isElectric ? 'Зарядок ще немає. Додайте першу зарядку!' : 'Заправок ще немає. Додайте першу заправку!'}
                  </td>
                </tr>
              ) : filteredRefuels.length > 0 ? (
                filteredRefuels.map((item, index) => (
                  <tr key={index}>
                    <td className={`${styles.colDate} ${styles.boldText}`}>{item.date}</td>
                    <td className={`${styles.colStation} ${styles.boldText}`}>{item.station}</td>
                    <td className={`${styles.colType} ${styles.boldText}`}>{item.fuelType}</td>
                    <td className={`${styles.colVolume} ${styles.boldText}`}>
                      {item.volume} {isElectric ? 'кВт·год' : 'л'}
                    </td>
                    <td className={`${styles.colPrice} ${styles.boldText}`}>{item.price} грн</td>
                    <td className={`${styles.colSum} ${styles.boldText}`}>{item.totalSum} грн</td>
                    <td className={`${styles.colMileage} ${styles.boldText}`}>
                      {Number(item.mileage).toLocaleString('uk-UA')} км
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#8c8585', padding: '24px' }}>
                    Записи за вказаними фільтрами не знайдені
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {hasCars && (
        <AddRefuelModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onAddRefuel={handleAddRefuel}
          maxCurrentMileage={maxCurrentMileage}
          initialCarName={carDisplayName}
          refuelList={refuelList}
        />
      )}
    </div>
  );
};