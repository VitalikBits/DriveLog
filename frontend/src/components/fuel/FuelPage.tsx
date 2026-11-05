import React, { useState } from 'react';
import styles from './FuelPage.module.css';
import { AddRefuelModal } from './AddRefuelModal';
import type { RefuelData } from './AddRefuelModal';

interface CarOption {
  name: string;
  fuel_type: 'PETROL' | 'DIESEL' | 'ELECTRIC';
}

const carsList: CarOption[] = [
  { name: 'Volkswagen Passat B8', fuel_type: 'PETROL' },
  { name: 'Audi A6 C8', fuel_type: 'DIESEL' },
  { name: 'Tesla Model 3', fuel_type: 'ELECTRIC' },
];

export const FuelPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('За весь час');

  // Стейти для випадаючих меню
  const [isCarDropdownOpen, setIsCarDropdownOpen] = useState(false);
  const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);

  // Стейт для навігації по роках та місяцях
  const currentYear = new Date().getFullYear();
  const [pickerYear, setPickerYear] = useState(currentYear);

  const [selectedCar, setSelectedCar] = useState<CarOption>(carsList[0]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const isElectric = selectedCar.fuel_type === 'ELECTRIC';

  // Парсер дати "ДД.ММ.РРРР" у Date
  const parseDateStr = (str: string) => {
    const parts = str.split('.');
    if (parts.length !== 3) return new Date(0);
    return new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
  };

  const [refuelList, setRefuelList] = useState<RefuelData[]>([
    {
      date: '28.10.2026',
      station: 'YASNO E-mobility',
      fuelType: 'CCS Combo 2 (DC)',
      volume: '45',
      price: '14.50',
      totalSum: '652.50',
      mileage: '15200',
      isFullTank: true,
    },
    {
      date: '20.10.2026',
      station: 'ОККО',
      fuelType: 'ДП Євро',
      volume: '12',
      price: '104.90',
      totalSum: '1258.80',
      mileage: '230000',
      isFullTank: true,
    },
    {
      date: '15.10.2026',
      station: 'ОККО',
      fuelType: 'A-95 Pulls',
      volume: '40',
      price: '95.90',
      totalSum: '3836',
      mileage: '45200',
      isFullTank: true,
    },
    {
      date: '10.10.2026',
      station: 'WOG',
      fuelType: 'A-95',
      volume: '35',
      price: '56.90',
      totalSum: '1992',
      mileage: '44800',
      isFullTank: false,
    },
    {
      date: '01.10.2026',
      station: 'Sokar',
      fuelType: 'ДП Nano',
      volume: '50',
      price: '54.50',
      totalSum: '2725',
      mileage: '44200',
      isFullTank: true,
    },
  ]);

  // Хронологічне сортування при додаванні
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

  const monthNames = [
    'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
    'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
  ];

  const yearsList = [currentYear];

  // Фільтрація списку
  const filteredRefuels = refuelList.filter((item) => {
    const query = searchQuery.trim().toLowerCase();
    
    // Пошук здійснюється виключно по назві АЗС / станції
    const matchesSearch =
      query === '' ||
      item.station.toLowerCase().includes(query);

    let matchesPeriod = true;
    const [, month, year] = item.date.split('.');

    if (selectedPeriod !== 'За весь час') {
      const [selMonthName, selYear] = selectedPeriod.split(' ');
      const selMonthIdx = monthNames.indexOf(selMonthName) + 1;
      const formattedSelMonth = String(selMonthIdx).padStart(2, '0');

      matchesPeriod = month === formattedSelMonth && year === selYear;
    }

    return matchesSearch && matchesPeriod;
  });

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>{isElectric ? 'Зарядки' : 'Заправки'}</h1>
        <p className={styles.subtitle}>
          {isElectric 
            ? 'Історія зарядок та аналітика витрат електроенергії' 
            : 'Історія заправок та аналітика витрат пального'}
        </p>
      </div>

      {/* Control Bar */}
      <div className={styles.controlBar}>
        <div className={styles.selectWrapper}>
          <div
            className={styles.carSelectBtn}
            onClick={() => setIsCarDropdownOpen(!isCarDropdownOpen)}
          >
            <span>{selectedCar.name}</span>
            <span className={styles.selectArrow}></span>
          </div>

          {isCarDropdownOpen && (
            <div className={styles.dropdownMenu}>
              {carsList.map((car) => {
                const isActive = car.name === selectedCar.name;
                return (
                  <div
                    key={car.name}
                    className={`${styles.dropdownItem} ${isActive ? styles.dropdownItemActive : ''}`}
                    onClick={() => {
                      setSelectedCar(car);
                      setIsCarDropdownOpen(false);
                    }}
                  >
                    <span>{car.name}</span>
                    {isActive && <span className={styles.checkIcon}>✓</span>}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button 
          className={styles.addButton}
          onClick={() => setIsModalOpen(true)}
        >
          {isElectric ? '+ Додати зарядку' : '+ Додати заправку'}
        </button>
      </div>

      {/* 3 Картки статистики */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>{isElectric ? '⚡' : '⛽'}</div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Середня витрата</span>
            <span className={styles.statValue}>
              {isElectric ? '16.5 кВт·год / 100 км' : '7.8 л / 100 км'}
            </span>
            <span className={styles.statSubtext}>
              {isElectric ? 'За останні 5 зарядок' : 'За останні 5 заправок'}
            </span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>💲</div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Витрати у жовтні</span>
            <span className={styles.statValue}>
              {isElectric ? '1 850 грн' : '4 850 грн'}
            </span>
            <span className={styles.statSubtext}>
              {isElectric ? 'Всього 140 кВт·год енергії' : 'Всього 90 л пального'}
            </span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>%</div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Середня ціна</span>
            <span className={styles.statValue}>
              {isElectric ? '14.50 грн / кВт·год' : '54.50 грн / л'}
            </span>
            <span className={styles.statSubtext}>
              {isElectric ? 'Остання зарядка: YASNO' : 'Остання заправка: ОККО'}
            </span>
          </div>
        </div>
      </div>

      {/* Таблиця заправок / зарядок */}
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
              />
            </div>

            {/* Компактний фільтр періоду */}
            <div className={styles.selectWrapper} style={{ position: 'relative' }}>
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
                    className={`${styles.dropdownItem} ${selectedPeriod === 'За весь час' ? styles.dropdownItemActive : ''}`}
                    onClick={() => {
                      setSelectedPeriod('За весь час');
                      setIsPeriodDropdownOpen(false);
                    }}
                  >
                    <span>За весь час</span>
                    {selectedPeriod === 'За весь час' && <span className={styles.checkIcon}>✓</span>}
                  </div>

                  <div
                    className={styles.dropdownItem}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMonthPickerOpen(true);
                    }}
                  >
                    <span>Вибрати місяць...</span>
                    <span style={{ fontSize: '10px', color: '#8c8585' }}>▶</span>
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
                    boxSizing: 'border-box'
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{ position: 'relative', marginBottom: '12px' }}>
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
                        gap: '8px'
                      }}
                      onClick={() => setIsYearDropdownOpen(!isYearDropdownOpen)}
                    >
                      <span>{pickerYear}</span>
                      <span className={styles.selectArrow} style={{ transform: isYearDropdownOpen ? 'rotate(180deg)' : 'none' }}></span>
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
                          overflowY: 'auto'
                        }}
                      >
                        {yearsList.map((y) => (
                          <div
                            key={y}
                            className={`${styles.dropdownItem} ${pickerYear === y ? styles.dropdownItemActive : ''}`}
                            onClick={() => {
                              setPickerYear(y);
                              setIsYearDropdownOpen(false);
                            }}
                          >
                            <span>{y}</span>
                            {pickerYear === y && <span className={styles.checkIcon}>✓</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                    {monthNames.map((mName) => {
                      const formattedCheck = `${mName} ${pickerYear}`;
                      const isSelected = selectedPeriod === formattedCheck;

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
                            backgroundColor: isSelected ? '#8b1a2b' : '#f8f9fa',
                            color: isSelected ? '#ffffff' : '#212529',
                            transition: 'all 0.15s ease'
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

        {/* Контейнер таблиці із прихованим скролом та фіксованою шапкою */}
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.colDate}>Дата</th>
                <th className={styles.colStation}>
                  {isElectric ? 'Зарядна станція' : 'АЗС'}
                </th>
                <th className={styles.colType}>
                  {isElectric ? 'Тип зарядки' : 'Тип пального'}
                </th>
                <th className={styles.colVolume}>
                  {isElectric ? "Об'єм, кВт·год" : "Об'єм, л"}
                </th>
                <th className={styles.colPrice}>
                  {isElectric ? 'Ціна / кВт·год' : 'Ціна / л'}
                </th>
                <th className={styles.colSum}>Сума</th>
                <th className={styles.colMileage}>Пробіг</th>
              </tr>
            </thead>
            <tbody>
              {filteredRefuels.length > 0 ? (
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
                    {isElectric 
                      ? 'Зарядки за вказаними фільтрами не знайдені' 
                      : 'Заправки за вказаними фільтрами не знайдені'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddRefuelModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddRefuel={handleAddRefuel}
        maxCurrentMileage={maxCurrentMileage}
        initialCarName={selectedCar.name}
        refuelList={refuelList}
      />
    </div>
  );
};