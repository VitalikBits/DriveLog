import React, { useState } from 'react';
import styles from './FuelPage.module.css';
import { AddRefuelModal } from './AddRefuelModal';
import type { RefuelData } from './AddRefuelModal';

export const FuelPage: React.FC = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedPeriod, setSelectedPeriod] = useState('За весь час');

    // Стейти для випадаючих меню
    const [isCarDropdownOpen, setIsCarDropdownOpen] = useState(false);
    const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);
    const [selectedCar, setSelectedCar] = useState('Volkswagen Passat B8');

    // Стейт відкриття модального вікна
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Початковий список заправок
    const [refuelList, setRefuelList] = useState<RefuelData[]>([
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

    // Обробник додавання нової заправки
    const handleAddRefuel = (newRefuel: RefuelData) => {
        setRefuelList([newRefuel, ...refuelList]);
    };

    // Знаходимо максимальний поточний пробіг для валідації у модалці
    const maxCurrentMileage = refuelList.reduce((max, item) => {
        const num = parseFloat(item.mileage.replace(/\s/g, '')) || 0;
        return num > max ? num : max;
    }, 0);

    // Логіка фільтрації списку заправок
    const filteredRefuels = refuelList.filter((item) => {
        const query = searchQuery.trim().toLowerCase();
        const matchesSearch =
            query === '' ||
            item.station.toLowerCase().includes(query) ||
            item.fuelType.toLowerCase().includes(query);

        let matchesPeriod = true;
        if (selectedPeriod === 'За цей місяць') {
            const [day, month, year] = item.date.split('.');
            const today = new Date();
            const currentMonth = String(today.getMonth() + 1).padStart(2, '0');
            const currentYear = String(today.getFullYear());

            matchesPeriod = month === currentMonth && year === currentYear;
        }

        return matchesSearch && matchesPeriod;
    });

    const cars = ['Volkswagen Passat B8', 'Audi A6 C8', 'BMW 5 Series'];

    return (
        <div className={styles.container}>
            {/* Header */}
            <div className={styles.header}>
                <h1 className={styles.title}>Заправки</h1>
                <p className={styles.subtitle}>Історія заправок та аналітика витрат пального</p>
            </div>

            {/* Control Bar */}
            <div className={styles.controlBar}>
                <div className={styles.selectWrapper}>
                    <div
                        className={styles.carSelectBtn}
                        onClick={() => setIsCarDropdownOpen(!isCarDropdownOpen)}
                    >
                        <span>{selectedCar}</span>
                        <span className={styles.selectArrow}></span>
                    </div>

                    {isCarDropdownOpen && (
                        <div className={styles.dropdownMenu}>
                            {cars.map((car) => {
                                const isActive = car === selectedCar;
                                return (
                                    <div
                                        key={car}
                                        className={`${styles.dropdownItem} ${isActive ? styles.dropdownItemActive : ''}`}
                                        onClick={() => {
                                            setSelectedCar(car);
                                            setIsCarDropdownOpen(false);
                                        }}
                                    >
                                        <span>{car}</span>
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
                    + Додати заправку
                </button>
            </div>

            {/* 3 Картки статистики */}
            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <div className={styles.statIcon}>⛽</div>
                    <div className={styles.statContent}>
                        <span className={styles.statLabel}>Середня витрата</span>
                        <span className={styles.statValue}>7.8 л / 100 км</span>
                        <span className={styles.statSubtext}>За останні 5 заправок</span>
                    </div>
                </div>

                <div className={styles.statCard}>
                    <div className={styles.statIcon}>💲</div>
                    <div className={styles.statContent}>
                        <span className={styles.statLabel}>Витрати у жовтні</span>
                        <span className={styles.statValue}>4 850 грн</span>
                        <span className={styles.statSubtext}>Всього 90 л пального</span>
                    </div>
                </div>

                <div className={styles.statCard}>
                    <div className={styles.statIcon}>%</div>
                    <div className={styles.statContent}>
                        <span className={styles.statLabel}>Середня ціна</span>
                        <span className={styles.statValue}>54.50 грн / л</span>
                        <span className={styles.statSubtext}>Остання заправка: ОККО</span>
                    </div>
                </div>
            </div>

            {/* Таблиця заправок */}
            <div className={styles.tableCard}>
                <div className={styles.tableHeader}>
                    <h2 className={styles.tableTitle}>Історія заправок</h2>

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
                                placeholder="Пошук АЗС..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className={styles.searchInput}
                            />
                        </div>

                        <div className={styles.selectWrapper}>
                            <div
                                className={styles.filterSelectBtn}
                                onClick={() => setIsPeriodDropdownOpen(!isPeriodDropdownOpen)}
                            >
                                <span>{selectedPeriod}</span>
                                <span className={styles.selectArrow}></span>
                            </div>

                            {isPeriodDropdownOpen && (
                                <div className={styles.dropdownMenu}>
                                    {['За весь час', 'За цей місяць'].map((period) => {
                                        const isActive = period === selectedPeriod;
                                        return (
                                            <div
                                                key={period}
                                                className={`${styles.dropdownItem} ${isActive ? styles.dropdownItemActive : ''}`}
                                                onClick={() => {
                                                    setSelectedPeriod(period);
                                                    setIsPeriodDropdownOpen(false);
                                                }}
                                            >
                                                <span>{period}</span>
                                                {isActive && <span className={styles.checkIcon}>✓</span>}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Контейнер адаптивної прокрутки для мобільних екранів */}
                <div className={styles.tableContainer}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th className={styles.colDate}>Дата</th>
                                <th className={styles.colStation}>АЗС</th>
                                <th className={styles.colType}>Тип пального</th>
                                <th className={styles.colVolume}>Об'єм</th>
                                <th className={styles.colPrice}>Ціна / л</th>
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
                                        <td className={`${styles.colVolume} ${styles.boldText}`}>{item.volume} л</td>
                                        <td className={`${styles.colPrice} ${styles.boldText}`}>{item.price} грн</td>
                                        <td className={`${styles.colSum} ${styles.boldText}`}>{item.totalSum} грн</td>
                                        <td className={`${styles.colMileage} ${styles.boldText}`}>{Number(item.mileage).toLocaleString('uk-UA')} км</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={7} style={{ textAlign: 'center', color: '#8c8585', padding: '24px' }}>
                                        Заправки за вказаними фільтрами не знайдені
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Модальне вікно додавання заправки */}
            <AddRefuelModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onAddRefuel={handleAddRefuel}
                maxCurrentMileage={maxCurrentMileage}
            />
        </div>
    );
};