import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, Check } from 'lucide-react';

import { ReportsStats } from './ReportsStats';
import { ExpensesChart } from './ExpensesChart';
import type { ExpenseChartPoint } from './ExpensesChart';

import { analyticsService } from '../../services/analyticsService';
import { fuelService } from '../../services/fuelService';

import type { Analytics } from '../../types/analytics.types';
import type { FuelType } from '../../types/vehicle.types';

import styles from './ReportsPage.module.css';

interface CarOption {
    id: string | number;
    brand?: string;
    model?: string;
    name?: string;
    fuel_type?: string;
    fuelType?: string;
}

interface ReportsPageProps {
    cars: CarOption[];
    selectedCarId: string | null;
    setSelectedCarId: (id: string | null) => void;
}

interface SelectedMonth {
    month: number;
    year: number;
}

interface ReportData {
    analytics: Analytics;
    averageConsumption: number | null;
    chartData: ExpenseChartPoint[];
}

interface ReportState {
    key: string;
    data: ReportData | null;
    isLoading: boolean;
    hasError: boolean;
}

const monthNames = [
    'Січень',
    'Лютий',
    'Березень',
    'Квітень',
    'Травень',
    'Червень',
    'Липень',
    'Серпень',
    'Вересень',
    'Жовтень',
    'Листопад',
    'Грудень',
];

const shortMonthNames = [
    'Січ', 'Лют', 'Бер', 'Кві',
    'Тра', 'Чер', 'Лип', 'Сер',
    'Вер', 'Жов', 'Лис', 'Гру',
];

// Тимчасовий режим для перевірки дизайну.
// Перед фінальним тестуванням видалимо.
const DEMO_MODE = import.meta.env.DEV && true;

const getCarName = (car: CarOption): string =>
    car.name ||
    `${car.brand || ''} ${car.model || ''}`.trim() ||
    'Автомобіль';

// Форматування дати без зміщення часового поясу
const formatDate = (
    year: number,
    month: number,
    day: number
): string => {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(
        day
    ).padStart(2, '0')}`;
};

// Формування параметрів API для вибраного місяця
const getPeriodParams = (
    period: SelectedMonth | null
) => {
    if (!period) {
        return {};
    }

    const lastDay = new Date(
        period.year,
        period.month + 1,
        0
    ).getDate();

    return {
        from: formatDate(period.year, period.month, 1),
        to: formatDate(
            period.year,
            period.month,
            lastDay
        ),
    };
};

// Тимчасові дані виключно для перевірки Figma
const getDemoData = (
    period: SelectedMonth | null,
    isElectric: boolean
): ReportData => {
    const currentYear = new Date().getFullYear();

    const demoRecords = [
        { month: 6, day: 5, fuel: 2000, service: 500 },
        { month: 7, day: 8, fuel: 2500, service: 1000 },
        { month: 8, day: 12, fuel: 3000, service: 1500 },
        { month: 9, day: 16, fuel: 3500, service: 2000 },
        { month: 10, day: 20, fuel: 5000, service: 3500 },
    ];

    const records = period
        ? demoRecords.filter(
            (record) =>
                period.year === currentYear &&
                record.month === period.month
        )
        : demoRecords;

    const fuelCost = records.reduce(
        (sum, record) => sum + record.fuel,
        0
    );

    const serviceCost = records.reduce(
        (sum, record) => sum + record.service,
        0
    );

    const totalCost = fuelCost + serviceCost;

    return {
        analytics: {
            total_cost: totalCost,
            fuel_cost: fuelCost,
            service_cost: serviceCost * 0.4,
            parts_cost: serviceCost * 0.6,
            current_mileage: 45200,
            cost_per_km: records.length > 0 ? 4.2 : null,
        },

        averageConsumption:
            records.length > 0
                ? isElectric
                    ? 18.5
                    : 7.8
                : null,

        chartData: records.map((record) => ({
            label: period
                ? `${String(record.day).padStart(2, '0')}.${String(
                    record.month + 1
                ).padStart(2, '0')}`
                : `${shortMonthNames[record.month]} ${currentYear}`,
            fuel: record.fuel,
            service: record.service,
        })),
    };
};

export const ReportsPage = ({
    cars,
    selectedCarId,
    setSelectedCarId,
}: ReportsPageProps) => {
    const currentYear = new Date().getFullYear();

    const [selectedPeriod, setSelectedPeriod] =
        useState<SelectedMonth | null>(null);

    const [pickerYear, setPickerYear] =
        useState(currentYear);

    const [isYearDropdownOpen, setIsYearDropdownOpen] =
        useState(false);

    const [openDropdown, setOpenDropdown] = useState<
        'car' | 'period' | 'month' | null
    >(null);

    const [reportState, setReportState] =
        useState<ReportState | null>(null);

    const carDropdownRef = useRef<HTMLDivElement>(null);
    const periodDropdownRef = useRef<HTMLDivElement>(null);
    const yearDropdownRef = useRef<HTMLDivElement>(null);

    const selectedCar = cars.find(
        (car) => String(car.id) === selectedCarId
    );

    const hasCars = cars.length > 0;

    const fuelType = (
        selectedCar?.fuel_type ||
        selectedCar?.fuelType ||
        ''
    ).toUpperCase() as FuelType;

    const isElectric = fuelType === 'ELECTRIC';

    const periodMonth = selectedPeriod?.month ?? null;
    const periodYear = selectedPeriod?.year ?? null;

    const requestKey = JSON.stringify([
        selectedCarId,
        periodMonth,
        periodYear,
        isElectric,
    ]);

    const periodLabel = selectedPeriod
        ? `${monthNames[selectedPeriod.month]} ${selectedPeriod.year}`
        : 'За весь час';

    // Закриття меню при натисканні за його межами
    useEffect(() => {
        const handleOutsideClick = (event: MouseEvent) => {
            const target = event.target as Node;

            if (!yearDropdownRef.current?.contains(target)) {
                setIsYearDropdownOpen(false);
            }

            if (
                !carDropdownRef.current?.contains(target) &&
                !periodDropdownRef.current?.contains(target)
            ) {
                setOpenDropdown(null);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpenDropdown(null);
                setIsYearDropdownOpen(false);
            }
        };

        document.addEventListener(
            'mousedown',
            handleOutsideClick
        );

        document.addEventListener(
            'keydown',
            handleEscape
        );

        return () => {
            document.removeEventListener(
                'mousedown',
                handleOutsideClick
            );

            document.removeEventListener(
                'keydown',
                handleEscape
            );
        };
    }, []);

    // Отримання даних для вибраного автомобіля та періоду
    useEffect(() => {
        if (!selectedCarId || DEMO_MODE) {
            return;
        }

        let cancelled = false;

        const period =
            periodMonth !== null && periodYear !== null
                ? {
                    month: periodMonth,
                    year: periodYear,
                }
                : null;

        const params = getPeriodParams(period);

        const loadReports = async () => {
            setReportState({
                key: requestKey,
                data: null,
                isLoading: true,
                hasError: false,
            });

            try {
                const [analytics, fuelLogs] =
                    await Promise.all([
                        analyticsService.getAnalytics(
                            selectedCarId,
                            params
                        ),
                        fuelService.getFuelLogs(selectedCarId),
                    ]);

                const filteredFuelLogs = fuelLogs.filter(
                    (log) => {
                        const date = log.date.slice(0, 10);

                        return (
                            (!params.from || date >= params.from) &&
                            (!params.to || date <= params.to)
                        );
                    }
                );

                // Середнє значення вже розрахованих
                // бекендом показників споживання
                const consumptionValues = filteredFuelLogs
                    .map((log) => log.consumption_l_per_100km)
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

                if (!cancelled) {
                    setReportState({
                        key: requestKey,
                        data: {
                            analytics,
                            averageConsumption,

                            // Реальні дані графіка підключимо
                            // після злиття гілки service-page.
                            chartData: [],
                        },
                        isLoading: false,
                        hasError: false,
                    });
                }
            } catch (error) {
                console.error(
                    'Помилка завантаження аналітики:',
                    error
                );

                if (!cancelled) {
                    setReportState({
                        key: requestKey,
                        data: null,
                        isLoading: false,
                        hasError: true,
                    });
                }
            }
        };

        void loadReports();

        return () => {
            cancelled = true;
        };
    }, [
        selectedCarId,
        periodMonth,
        periodYear,
        requestKey,
    ]);

    // Не показуємо дані попереднього автомобіля
    // або попереднього періоду
    const currentReport =
        reportState?.key === requestKey
            ? reportState
            : null;

    const reportData = !selectedCar
        ? null
        : DEMO_MODE
            ? getDemoData(selectedPeriod, isElectric)
            : currentReport?.data ?? null;

    const isLoading =
        Boolean(selectedCar) &&
        !DEMO_MODE &&
        (currentReport?.isLoading ?? true);

    const hasError =
        Boolean(selectedCar) &&
        !DEMO_MODE &&
        (currentReport?.hasError ?? false);

    // Закриваємо список років при закритті календаря
    useEffect(() => {
        if (openDropdown !== 'month') {
            setIsYearDropdownOpen(false);
        }
    }, [openDropdown]);

    // Зміна автомобіля
    const handleCarSelect = (carId: string) => {
        setSelectedCarId(carId);
        setSelectedPeriod(null);
        setPickerYear(currentYear);
        setOpenDropdown(null);
    };

    // Вибір усієї історії
    const handleAllTimeSelect = () => {
        setSelectedPeriod(null);
        setOpenDropdown(null);
    };

    // Вибір конкретного місяця
    const handleMonthSelect = (month: number) => {
        setSelectedPeriod({
            month,
            year: pickerYear,
        });

        setOpenDropdown(null);
    };

    // Поки використовуємо поточний рік.
    // Після інтеграції API додамо роки з історії автомобіля.
    const yearsList = [currentYear];

    return (
        <div className={styles.container}>
            {/* Заголовок сторінки */}
            <header className={styles.header}>
                <h1 className={styles.title}>Звіти</h1>

                <p className={styles.subtitle}>
                    Аналітика витрат на автомобіль,{' '}
                    {isElectric ? 'заряджання' : 'пальне'} та
                    обслуговування
                </p>
            </header>

            {/* Тимчасове позначення демонстраційного режиму */}
            {DEMO_MODE && selectedCar && (
                <div className={styles.demoNotice}>
                    Режим попереднього перегляду — демонстраційні
                    дані
                </div>
            )}

            {/* Панель керування */}
            <div className={styles.controlBar}>
                {/* Вибір автомобіля */}
                <div
                    ref={carDropdownRef}
                    className={styles.selectWrapper}
                >
                    <button
                        type="button"
                        className={styles.carSelectBtn}
                        disabled={!hasCars}
                        aria-expanded={openDropdown === 'car'}
                        onClick={() =>
                            setOpenDropdown(
                                openDropdown === 'car' ? null : 'car'
                            )
                        }
                    >
                        <span>
                            {!hasCars
                                ? 'Автомобілі відсутні'
                                : selectedCar
                                    ? getCarName(selectedCar)
                                    : 'Вибрати автомобіль'}
                        </span>

                        <ChevronDown
                            size={16}
                            className={
                                openDropdown === 'car'
                                    ? styles.rotatedChevron
                                    : undefined
                            }
                        />
                    </button>

                    {openDropdown === 'car' && hasCars && (
                        <div className={styles.dropdownMenu}>
                            {cars.map((car) => (
                                <button
                                    type="button"
                                    key={car.id}
                                    className={`${styles.dropdownItem} ${String(car.id) === selectedCarId
                                        ? styles.activeItem
                                        : ''
                                        }`}
                                    onClick={() =>
                                        handleCarSelect(String(car.id))
                                    }
                                >
                                    <span>{getCarName(car)}</span>

                                    {String(car.id) === selectedCarId && (
                                        <Check size={16} />
                                    )}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Вибір періоду */}
                <div
                    ref={periodDropdownRef}
                    className={styles.periodWrapper}
                >
                    <button
                        type="button"
                        className={styles.periodBtn}
                        disabled={!selectedCar}
                        aria-expanded={
                            openDropdown === 'period' ||
                            openDropdown === 'month'
                        }
                        onClick={() =>
                            setOpenDropdown(
                                openDropdown === 'period' ||
                                    openDropdown === 'month'
                                    ? null
                                    : 'period'
                            )
                        }
                    >
                        <CalendarDays size={17} />

                        <span>{periodLabel}</span>

                        <ChevronDown
                            size={16}
                            className={
                                openDropdown === 'period' ||
                                    openDropdown === 'month'
                                    ? styles.rotatedChevron
                                    : undefined
                            }
                        />
                    </button>

                    {openDropdown === 'period' && (
                        <div className={styles.dropdownMenu}>
                            <button
                                type="button"
                                className={`${styles.dropdownItem} ${!selectedPeriod
                                    ? styles.activeItem
                                    : ''
                                    }`}
                                onClick={handleAllTimeSelect}
                            >
                                <span>За весь час</span>

                                {!selectedPeriod && <Check size={16} />}
                            </button>

                            <button
                                type="button"
                                className={`${styles.dropdownItem} ${selectedPeriod
                                    ? styles.activeItem
                                    : ''
                                    }`}
                                onClick={() => {
                                    setPickerYear(
                                        selectedPeriod?.year ?? currentYear
                                    );

                                    setOpenDropdown('month');
                                }}
                            >
                                <span>Вибрати місяць</span>

                                {selectedPeriod && <Check size={16} />}
                            </button>
                        </div>
                    )}

                    {/* Календар вибору місяця */}
                    {openDropdown === 'month' && (
                        <div className={styles.monthPicker}>
                            <div className={styles.monthPickerHeader}>
                                <span>Виберіть місяць</span>

                                <div
                                    ref={yearDropdownRef}
                                    className={styles.yearWrapper}
                                >
                                    <button
                                        type="button"
                                        className={styles.yearSelect}
                                        aria-label="Вибрати рік"
                                        aria-expanded={isYearDropdownOpen}
                                        onClick={() =>
                                            setIsYearDropdownOpen((previous) => !previous)
                                        }
                                    >
                                        <span>{pickerYear}</span>

                                        <ChevronDown
                                            size={14}
                                            className={
                                                isYearDropdownOpen
                                                    ? styles.rotatedChevron
                                                    : undefined
                                            }
                                        />
                                    </button>

                                    {isYearDropdownOpen && (
                                        <div className={styles.yearDropdown}>
                                            {yearsList.map((year) => (
                                                <button
                                                    type="button"
                                                    key={year}
                                                    className={`${styles.yearOption} ${pickerYear === year
                                                        ? styles.activeYear
                                                        : ''
                                                        }`}
                                                    onClick={() => {
                                                        setPickerYear(year);
                                                        setIsYearDropdownOpen(false);
                                                    }}
                                                >
                                                    <span>{year}</span>

                                                    {pickerYear === year && (
                                                        <Check size={14} />
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className={styles.monthGrid}>
                                {monthNames.map((month, index) => (
                                    <button
                                        type="button"
                                        key={month}
                                        className={`${styles.monthBtn} ${selectedPeriod?.month === index &&
                                            selectedPeriod?.year === pickerYear
                                            ? styles.activeMonth
                                            : ''
                                            }`}
                                        onClick={() =>
                                            handleMonthSelect(index)
                                        }
                                    >
                                        {month}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Статистичні картки */}
            <ReportsStats
                analytics={reportData?.analytics ?? null}
                fuelType={fuelType}
                averageConsumption={
                    reportData?.averageConsumption ?? null
                }
                isLoading={isLoading}
                hasError={hasError}
            />

            {/* Графік динаміки витрат */}
            <div className={styles.chartSection}>
                {!DEMO_MODE &&
                    selectedCar &&
                    !isLoading &&
                    !hasError ? (
                    <div className={styles.pendingChart}>
                        <h2>Динаміка витрат</h2>

                        <p>
                            Підключення історії сервісних витрат ще
                            не завершено.
                        </p>
                    </div>
                ) : (
                    <ExpensesChart
                        data={reportData?.chartData ?? []}
                        isElectric={isElectric}
                        hasCar={Boolean(selectedCar)}
                        isFiltered={selectedPeriod !== null}
                        isLoading={isLoading}
                        hasError={hasError}
                    />
                )}
            </div>
        </div>
    );
};