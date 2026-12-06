
import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, Check, Download } from 'lucide-react';

import { ReportsStats } from './ReportsStats';
import { ExpensesChart } from './ExpensesChart';
import type { ExpenseChartPoint } from './ExpensesChart';

import { downloadVehicleReport } from '../../services/reportService';
import { analyticsService } from '../../services/analyticsService';
import { fuelService } from '../../services/fuelService';
import { serviceService } from '../../services/serviceService';

import type { Analytics, AnalyticsParams } from '../../types/analytics.types';
import type { FuelType } from '../../types/vehicle.types';
import type { FuelLog } from '../../types/fuel.types';
import type { ServiceLog } from '../../types/service.types';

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

interface HistoryState {
    vehicleId: string;
    years: number[];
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

// Отримання назви автомобіля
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
): AnalyticsParams => {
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
        to: formatDate(period.year, period.month, lastDay),
    };
};

// Фільтрація записів за вибраним періодом
const filterByPeriod = <T extends { date: string }>(
    logs: T[],
    params: AnalyticsParams
): T[] => {
    return logs.filter((log) => {
        const date = log.date.slice(0, 10);

        return (
            (!params.from || date >= params.from) &&
            (!params.to || date <= params.to)
        );
    });
};

// Розрахунок середнього значення показників споживання
const getAverageConsumption = (
    fuelLogs: FuelLog[]
): number | null => {
    const values = fuelLogs
        .map((log) => log.consumption_l_per_100km)
        .filter(
            (value): value is number =>
                typeof value === 'number' &&
                Number.isFinite(value)
        );

    if (values.length === 0) {
        return null;
    }

    return values.reduce(
        (sum, value) => sum + value,
        0
    ) / values.length;
};

// Формування списку років з усієї історії автомобіля
const getAvailableYears = (
    fuelLogs: FuelLog[],
    serviceLogs: ServiceLog[]
): number[] => {
    const currentYear = new Date().getFullYear();

    const years = new Set<number>([currentYear]);

    [...fuelLogs, ...serviceLogs].forEach((log) => {
        const year = Number(log.date.slice(0, 4));

        if (
            Number.isInteger(year) &&
            year > 0 &&
            year <= currentYear
        ) {
            years.add(year);
        }
    });

    return Array.from(years).sort((a, b) => b - a);
};

// Формування даних для графіка
const buildChartData = (
    fuelLogs: FuelLog[],
    serviceLogs: ServiceLog[],
    period: SelectedMonth | null
): ExpenseChartPoint[] => {
    const groups = new Map<
        string,
        { fuel: number; service: number }
    >();

    // Групування витрат за днями або місяцями.
    // Суми накопичуємо в копійках для точності.
    const addExpense = (
        date: string,
        amount: number,
        category: 'fuel' | 'service'
    ) => {
        const normalizedDate = date.slice(0, 10);

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(normalizedDate) ||
            !Number.isFinite(amount)
        ) {
            return;
        }

        const key = period
            ? normalizedDate
            : normalizedDate.slice(0, 7);

        const group = groups.get(key) ?? {
            fuel: 0,
            service: 0,
        };

        group[category] += Math.round(amount * 100);

        groups.set(key, group);
    };

    // Витрати на пальне або заряджання
    fuelLogs.forEach((log) => {
        addExpense(
            log.date,
            Number(log.cost),
            'fuel'
        );
    });

    // Загальна вартість робіт та запчастин
    serviceLogs.forEach((log) => {
        addExpense(
            log.date,
            Number(log.total_cost),
            'service'
        );
    });

    // Сортування записів у хронологічному порядку
    return Array.from(groups.entries())
        .sort(([firstDate], [secondDate]) =>
            firstDate.localeCompare(secondDate)
        )
        .map(([date, expenses]) => {
            const year = date.slice(0, 4);
            const month = Number(date.slice(5, 7)) - 1;

            const label = period
                ? `${date.slice(8, 10)}.${date.slice(5, 7)}`
                : `${shortMonthNames[month]} ${year}`;

            return {
                label,
                fuel: expenses.fuel / 100,
                service: expenses.service / 100,
            };
        });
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

    const [isDownloadingReport, setIsDownloadingReport] = useState(false);

    const [reportState, setReportState] =
        useState<ReportState | null>(null);

    const [historyState, setHistoryState] =
        useState<HistoryState | null>(null);

    const carDropdownRef = useRef<HTMLDivElement>(null);
    const periodDropdownRef = useRef<HTMLDivElement>(null);
    const yearDropdownRef = useRef<HTMLDivElement>(null);

    const selectedCar = cars.find(
        (car) => String(car.id) === selectedCarId
    );

    const hasCars = cars.length > 0;

    const vehicleId = selectedCar
        ? String(selectedCar.id)
        : null;

    const fuelType = (
        selectedCar?.fuel_type ||
        selectedCar?.fuelType ||
        ''
    ).toUpperCase() as FuelType;

    const isElectric = fuelType === 'ELECTRIC';

    const periodMonth = selectedPeriod?.month ?? null;
    const periodYear = selectedPeriod?.year ?? null;

    const requestKey = JSON.stringify([
        vehicleId,
        periodMonth,
        periodYear,
        isElectric,
    ]);

    const periodLabel = selectedPeriod
        ? `${monthNames[selectedPeriod.month]} ${selectedPeriod.year}`
        : 'За весь час';

    // Роки доступні лише для поточного автомобіля
    const yearsList =
        historyState?.vehicleId === vehicleId
            ? historyState.years
            : [currentYear];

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

    // Отримання реальної аналітики та історії автомобіля
    useEffect(() => {
        if (!vehicleId) {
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
                // Паралельне завантаження трьох джерел даних
                const [analytics, fuelLogs, serviceLogs] =
                    await Promise.all([
                        analyticsService.getAnalytics(
                            vehicleId,
                            params
                        ),
                        fuelService.getFuelLogs(vehicleId),
                        serviceService.getServiceLogs(vehicleId),
                    ]);

                // Визначення років з повної історії
                const years = getAvailableYears(
                    fuelLogs,
                    serviceLogs
                );

                // Фільтрація записів для вибраного періоду
                const filteredFuelLogs = filterByPeriod(
                    fuelLogs,
                    params
                );

                const filteredServiceLogs = filterByPeriod(
                    serviceLogs,
                    params
                );

                // Середня витрата пального або електроенергії
                const averageConsumption =
                    getAverageConsumption(filteredFuelLogs);

                // Формування графіка витрат
                const chartData = buildChartData(
                    filteredFuelLogs,
                    filteredServiceLogs,
                    period
                );

                // Не оновлюємо стан після зміни автомобіля
                // або вибраного періоду
                if (!cancelled) {
                    setHistoryState({
                        vehicleId,
                        years,
                    });

                    setReportState({
                        key: requestKey,
                        data: {
                            analytics,
                            averageConsumption,
                            chartData,
                        },
                        isLoading: false,
                        hasError: false,
                    });
                }
            } catch (error) {
                if (!cancelled) {
                    console.error(
                        'Помилка завантаження аналітики:',
                        error
                    );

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
        vehicleId,
        periodMonth,
        periodYear,
        requestKey,
    ]);

    // Захист від відображення застарілих даних
    const currentReport =
        reportState?.key === requestKey
            ? reportState
            : null;

    const reportData = selectedCar
        ? currentReport?.data ?? null
        : null;

    const isLoading =
        Boolean(selectedCar) &&
        (currentReport?.isLoading ?? true);

    const hasError =
        Boolean(selectedCar) &&
        (currentReport?.hasError ?? false);

    // Закриття списку років при закритті календаря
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
        setIsYearDropdownOpen(false);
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

    // Завантаження PDF для вибраного автомобіля та періоду
    const handleDownloadReport = async () => {
        if (!vehicleId || isDownloadingReport) return;

        setIsDownloadingReport(true);
        try {
            await downloadVehicleReport(vehicleId, getPeriodParams(selectedPeriod));
        } catch (error) {
            console.error('Помилка завантаження PDF:', error);
            window.alert('Не вдалося завантажити PDF-звіт. Спробуйте ще раз.');
        } finally {
            setIsDownloadingReport(false);
        }
    };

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
                                    className={`${styles.dropdownItem} ${
                                        String(car.id) === selectedCarId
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

                <div className={styles.actionsGroup}>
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
                                    className={`${styles.dropdownItem} ${
                                        !selectedPeriod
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
                                    className={`${styles.dropdownItem} ${
                                        selectedPeriod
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
                                                setIsYearDropdownOpen(
                                                    (previous) => !previous
                                                )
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
                                                        className={`${styles.yearOption} ${
                                                            pickerYear === year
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
                                            className={`${styles.monthBtn} ${
                                                selectedPeriod?.month === index &&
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
                    <button
                        type="button"
                        className={styles.actionButton}
                        disabled={!vehicleId || isDownloadingReport}
                        onClick={handleDownloadReport}
                        aria-busy={isDownloadingReport}
                        title={`Завантажити PDF-звіт: ${periodLabel}`}
                    >
                        <Download size={16} />
                        {isDownloadingReport ? 'Завантаження...' : 'PDF-звіт'}
                    </button>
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
                <ExpensesChart
                    data={reportData?.chartData ?? []}
                    isElectric={isElectric}
                    hasCar={Boolean(selectedCar)}
                    isFiltered={selectedPeriod !== null}
                    isLoading={isLoading}
                    hasError={hasError}
                />
            </div>
        </div>
    );
};
