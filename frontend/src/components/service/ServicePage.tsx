
import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import {
    Wrench,
    CalendarCheck,
    Gauge,
    Download,
    Search,
    SearchX,
    CarFront,
} from 'lucide-react';

import styles from './ServicePage.module.css';
import { MaintenanceIndicator } from './MaintenanceIndicator';
import { AddServiceModal } from './AddServiceModal';
import { ServiceDetailsModal } from './ServiceDetailsModal';
import { serviceService } from '../../services/serviceService';
import { downloadVehicleReport } from '../../services/reportService';
import type { ReportParams } from '../../services/reportService';
import type { Vehicle } from '../../types/vehicle.types';
import type {
    ServiceLog,
    ServiceCategory,
    MaintenanceStatus,
    CreateServiceLogPayload,
    UpdateServiceLogPayload,
} from '../../types/service.types';

interface ServicePageProps {
    cars: Vehicle[];
    selectedCarId: string | null;
    setSelectedCarId: Dispatch<SetStateAction<string | null>>;
    onCarsUpdated: () => Promise<void>;
}

// Українські назви категорій
const categoryLabels: Record<ServiceCategory, string> = {
    OIL: 'Олива',
    BRAKES: 'Гальма',
    SUSPENSION: 'Підвіска',
    PARTS: 'Запчастини',
    LABOR: 'Роботи',
    OTHER: 'Інше',
};

const monthNames = [
    'Січень', 'Лютий', 'Березень',
    'Квітень', 'Травень', 'Червень',
    'Липень', 'Серпень', 'Вересень',
    'Жовтень', 'Листопад', 'Грудень',
];

// Форматування числових значень
const formatNumber = (value: number) =>
    value.toLocaleString('uk-UA', {
        maximumFractionDigits: 2,
    });

// Форматування дати
const displayDate = (value: string) => {
    const [year, month, day] = value.slice(0, 10).split('-');
    return `${day}.${month}.${year}`;
};

export const ServicePage = ({
    cars,
    selectedCarId,
    setSelectedCarId,
    onCarsUpdated,
}: ServicePageProps) => {
    const [serviceLogs, setServiceLogs] = useState<ServiceLog[]>([]);
    const [maintenance, setMaintenance] =
        useState<MaintenanceStatus | null>(null);

    const [loadedVehicleId, setLoadedVehicleId] =
        useState<string | null>(null);

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [isDownloadingReport, setIsDownloadingReport] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedPeriod, setSelectedPeriod] =
        useState('За весь час');

    const [isCarDropdownOpen, setIsCarDropdownOpen] =
        useState(false);

    const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] =
        useState(false);

    const [isMonthPickerOpen, setIsMonthPickerOpen] =
        useState(false);

    const [pickerYear, setPickerYear] =
        useState(new Date().getFullYear());

    const [isYearDropdownOpen, setIsYearDropdownOpen] =
        useState(false);

    const [reloadKey, setReloadKey] = useState(0);

    // Стан модального вікна додавання ТО
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    // Вибраний запис для перегляду деталей
    const [selectedServiceLog, setSelectedServiceLog] =
        useState<ServiceLog | null>(null);

    // Вибраний запис для редагування
    const [editingServiceLog, setEditingServiceLog] =
        useState<ServiceLog | null>(null);

    const selectedCar = cars.find(
        car => String(car.id) === selectedCarId
    );

    const vehicleId = selectedCar
        ? String(selectedCar.id)
        : null;

    // Завантаження історії та стану ТО
    useEffect(() => {
        setServiceLogs([]);
        setMaintenance(null);
        setLoadedVehicleId(null);
        setError('');

        if (!vehicleId) {
            setIsLoading(false);
            return;
        }

        let cancelled = false;

        setIsLoading(true);

        Promise.all([
            serviceService.getServiceLogs(vehicleId),
            serviceService.getMaintenanceStatus(vehicleId),
        ])
            .then(([logs, status]) => {
                if (cancelled) return;

                setServiceLogs(logs);
                setMaintenance(status);
                setLoadedVehicleId(vehicleId);
            })
            .catch(error => {
                if (cancelled) return;

                console.error(
                    'Помилка завантаження обслуговування:',
                    error
                );

                setError(
                    'Не вдалося завантажити дані обслуговування.'
                );
                setLoadedVehicleId(vehicleId);
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [vehicleId, reloadKey]);

    // Скидання фільтрів при зміні автомобіля
    useEffect(() => {
        setSearchQuery('');
        setSelectedPeriod('За весь час');
        setIsCarDropdownOpen(false);
        setIsPeriodDropdownOpen(false);
        setIsMonthPickerOpen(false);
        setIsYearDropdownOpen(false);
        setPickerYear(new Date().getFullYear());
    }, [vehicleId]);

    // Не показуємо дані попереднього автомобіля
    const isCurrentVehicleLoaded =
        vehicleId !== null &&
        loadedVehicleId === vehicleId;

    const logs = isCurrentVehicleLoaded
        ? serviceLogs
        : [];

    const currentMaintenance = isCurrentVehicleLoaded
        ? maintenance
        : null;

    const currentError = isCurrentVehicleLoaded
        ? error
        : '';

    const isDataLoading =
        vehicleId !== null &&
        (isLoading || !isCurrentVehicleLoaded);

    const hasLogs = logs.length > 0;

    const filtersDisabled =
        !selectedCar || !hasLogs || isDataLoading;

    // Роки, за які існують записи
    const yearsList = Array.from(
        new Set([
            new Date().getFullYear(),
            ...logs.map(log => Number(log.date.slice(0, 4))),
        ])
    ).sort((a, b) => b - a);

    // Сортування від найновішого запису
    const sortedLogs = [...logs].sort(
        (a, b) =>
            b.date.localeCompare(a.date) ||
            b.mileage - a.mileage ||
            b.created_at.localeCompare(a.created_at)
    );

    // Пошук за описом та фільтрація за місяцем
    const filteredLogs = sortedLogs.filter(log => {
        const searchOk = (log.description || '')
            .toLowerCase()
            .includes(searchQuery.trim().toLowerCase());

        if (selectedPeriod === 'За весь час') {
            return searchOk;
        }

        const [monthName, year] = selectedPeriod.split(' ');
        const monthIndex = monthNames.indexOf(monthName);

        const periodOk =
            Number(log.date.slice(0, 4)) === Number(year) &&
            Number(log.date.slice(5, 7)) === monthIndex + 1;

        return searchOk && periodOk;
    });

    // Загальні витрати на обслуговування
    const totalCost = logs.reduce(
        (sum, log) => sum + log.total_cost,
        0
    );

    // Найновіший запис обслуговування
    const lastService = sortedLogs[0];

    const isDataReady =
        isCurrentVehicleLoaded &&
        !isDataLoading &&
        !currentError;

    // Завантаження PDF за вибраний період
    const handleDownloadReport = async () => {
        if (!vehicleId || isDownloadingReport) return;

        setIsDownloadingReport(true);

        try {
            const params: ReportParams = {};

            if (selectedPeriod !== 'За весь час') {
                const [monthName, yearText] = selectedPeriod.split(' ');
                const monthIndex = monthNames.indexOf(monthName);
                const year = Number(yearText);

                if (monthIndex < 0 || !Number.isInteger(year)) {
                    throw new Error('Некоректний звітний період');
                }

                const month = String(monthIndex + 1).padStart(2, '0');
                const lastDay = new Date(year, monthIndex + 1, 0).getDate();

                params.from = `${year}-${month}-01`;
                params.to = `${year}-${month}-${lastDay}`;
            }

            await downloadVehicleReport(vehicleId, params);
        } catch (error) {
            console.error('Помилка завантаження PDF:', error);
            window.alert('Не вдалося завантажити PDF-звіт. Спробуйте ще раз.');
        } finally {
            setIsDownloadingReport(false);
        }
    };

    // Додавання нового запису обслуговування
    const handleAddService = async (
        targetVehicleId: string,
        data: CreateServiceLogPayload
    ) => {
        // Збереження запису на бекенді
        await serviceService.addServiceLog(
            targetVehicleId,
            data
        );

        // Оновлення автомобілів та поточного пробігу
        try {
            await onCarsUpdated();
        } catch (error) {
            console.error(
                'Запис ТО збережено, але не вдалося оновити гараж:',
                error
            );

            window.alert(
                'Запис ТО збережено. Не вдалося оновити дані гаража. ' +
                'Оновіть сторінку.'
            );
        }

        // Перемикаємося на автомобіль із нового запису
        setSelectedCarId(targetVehicleId);

        // Скидаємо фільтри, щоб новий запис був видимим
        setSearchQuery('');
        setSelectedPeriod('За весь час');

        // Повторно завантажуємо історію та стан ТО
        setReloadKey(prev => prev + 1);
    };

    // Редагування наявного запису обслуговування
    const handleEditService = async (
        targetVehicleId: string,
        logId: string,
        data: UpdateServiceLogPayload
    ) => {
        // Збереження змін на бекенді
        await serviceService.updateServiceLog(
            targetVehicleId,
            logId,
            data
        );

        // Повторно завантажуємо історію та стан ТО
        setReloadKey(prev => prev + 1);
    };

    return (
        <div className={styles.container}>

            {/* Заголовок сторінки */}
            <div className={styles.header}>
                <h1 className={styles.title}>Сервіс</h1>

                <p className={styles.subtitle}>
                    Історія обслуговування та контроль технічного стану авто
                </p>
            </div>

            {/* Вибір автомобіля та кнопки */}
            <div className={styles.controlBar}>
                <div className={styles.selectWrapper}>
                    <button
                        type="button"
                        className={styles.carSelectBtn}
                        disabled={!cars.length}
                        onClick={() => {
                            setIsCarDropdownOpen(!isCarDropdownOpen);
                            setIsPeriodDropdownOpen(false);
                        }}
                    >
                        <span>
                            {selectedCar
                                ? `${selectedCar.brand} ${selectedCar.model}`
                                : cars.length
                                    ? 'Оберіть автомобіль'
                                    : 'Автомобілі відсутні'}
                        </span>

                        {cars.length > 0 && (
                            <span className={styles.selectArrow} />
                        )}
                    </button>

                    {isCarDropdownOpen && cars.length > 0 && (
                        <div className={styles.dropdownMenu}>
                            {cars.map(car => (
                                <button
                                    type="button"
                                    key={car.id}
                                    className={`${styles.dropdownItem} ${String(car.id) === selectedCarId
                                        ? styles.dropdownItemActive
                                        : ''
                                        }`}
                                    onClick={() => {
                                        setSelectedCarId(String(car.id));
                                        setIsCarDropdownOpen(false);
                                    }}
                                >
                                    <span>
                                        {car.brand} {car.model}
                                    </span>

                                    {String(car.id) === selectedCarId && (
                                        <span className={styles.checkIcon}>✓</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className={styles.actionsGroup}>
                    <button
                        type="button"
                        className={styles.actionButton}
                        disabled={!selectedCar || isDownloadingReport}
                        onClick={handleDownloadReport}
                        aria-busy={isDownloadingReport}
                        title={`Завантажити PDF-звіт: ${selectedPeriod}`}
                    >
                        <Download size={16} />
                        {isDownloadingReport ? 'Завантаження...' : 'PDF-звіт'}
                    </button>

                    <button
                        type="button"
                        className={styles.actionButton}
                        disabled={!selectedCar || !isDataReady}
                        onClick={() => {
                            setIsCarDropdownOpen(false);
                            setIsPeriodDropdownOpen(false);
                            setIsMonthPickerOpen(false);
                            setIsYearDropdownOpen(false);
                            setIsAddModalOpen(true);
                        }}
                    >
                        + Додати запис ТО
                    </button>
                </div>
            </div>

            {/* Статистичні картки */}
            <div className={styles.statsGrid}>

                <div className={styles.statCard}>
                    <div className={styles.statIcon}>
                        <Wrench size={23} />
                    </div>

                    <div className={styles.statContent}>
                        <span className={styles.statLabel}>
                            Витрати на сервіс
                        </span>

                        <span className={styles.statValue}>
                            {isDataReady
                                ? `${formatNumber(totalCost)} грн`
                                : '–'}
                        </span>

                        <span className={styles.statSubtext}>
                            За весь час
                        </span>
                    </div>
                </div>

                <div className={styles.statCard}>
                    <div className={styles.statIcon}>
                        <CalendarCheck size={23} />
                    </div>

                    <div className={styles.statContent}>
                        <span className={styles.statLabel}>
                            Останнє ТО
                        </span>

                        <span className={styles.statValue}>
                            {lastService
                                ? displayDate(lastService.date)
                                : '–'}
                        </span>

                        <span className={styles.statSubtext}>
                            {lastService
                                ? categoryLabels[lastService.category]
                                : isDataLoading
                                    ? 'Завантаження...'
                                    : currentError
                                        ? 'Дані недоступні'
                                        : 'Записів ще немає'}
                        </span>
                    </div>
                </div>

                <div className={styles.statCard}>
                    <div className={styles.statIcon}>
                        <Gauge size={23} />
                    </div>

                    <div className={styles.statContent}>
                        <span className={styles.statLabel}>
                            До наступного ТО
                        </span>

                        <span className={styles.statValue}>
                            {hasLogs && currentMaintenance
                                ? `${formatNumber(
                                    currentMaintenance.km_until_next_service
                                )} км`
                                : '–'}
                        </span>

                        <span className={styles.statSubtext}>
                            {hasLogs && currentMaintenance
                                ? `Інтервал ${formatNumber(
                                    currentMaintenance.interval_km
                                )} км`
                                : isDataLoading
                                    ? 'Завантаження...'
                                    : currentError
                                        ? 'Дані недоступні'
                                        : 'Додайте перший запис ТО'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Індикатор наступного технічного обслуговування */}
            {selectedCar && isDataReady && hasLogs && currentMaintenance && (
                <MaintenanceIndicator
                    maintenance={currentMaintenance}
                    initialMileage={selectedCar.initial_mileage}
                />
            )}
            {/* Історія обслуговування */}
            <div className={styles.tableCard}>
                <div className={styles.tableHeader}>
                    <h2 className={styles.tableTitle}>
                        Історія обслуговування
                    </h2>

                    <div className={styles.filtersGroup}>

                        {/* Пошук */}
                        <div className={styles.searchInputWrapper}>
                            <Search
                                size={17}
                                className={styles.searchIcon}
                            />

                            <input
                                type="text"
                                className={styles.searchInput}
                                placeholder="Пошук за описом..."
                                aria-label="Пошук за описом робіт"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                disabled={filtersDisabled}
                            />
                        </div>

                        {/* Фільтр періоду */}
                        <div className={styles.selectWrapper}>
                            <button
                                type="button"
                                className={styles.filterSelectBtn}
                                disabled={filtersDisabled}
                                onClick={() => {
                                    setIsPeriodDropdownOpen(!isPeriodDropdownOpen);
                                    setIsMonthPickerOpen(false);
                                    setIsYearDropdownOpen(false);
                                    setIsCarDropdownOpen(false);
                                }}
                            >
                                <span>{selectedPeriod}</span>
                                <span className={styles.selectArrow} />
                            </button>

                            {isPeriodDropdownOpen && !isMonthPickerOpen && (
                                <div className={styles.periodDropdownMenu}>
                                    <button
                                        type="button"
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
                                    </button>

                                    <button
                                        type="button"
                                        className={styles.dropdownItem}
                                        onClick={() => setIsMonthPickerOpen(true)}
                                    >
                                        <span>Вибрати місяць...</span>
                                        <span>▶</span>
                                    </button>
                                </div>
                            )}

                            {/* Кастомний вибір місяця */}
                            {isPeriodDropdownOpen && isMonthPickerOpen && (
                                <div className={styles.monthPicker}>
                                    <div className={styles.yearWrapper}>
                                        <button
                                            type="button"
                                            className={styles.yearButton}
                                            onClick={() =>
                                                setIsYearDropdownOpen(!isYearDropdownOpen)
                                            }
                                        >
                                            {pickerYear}
                                            <span className={styles.selectArrow} />
                                        </button>

                                        {isYearDropdownOpen && (
                                            <div className={styles.yearDropdown}>
                                                {yearsList.map(year => (
                                                    <button
                                                        type="button"
                                                        key={year}
                                                        className={`${styles.dropdownItem} ${pickerYear === year
                                                            ? styles.dropdownItemActive
                                                            : ''
                                                            }`}
                                                        onClick={() => {
                                                            setPickerYear(year);
                                                            setIsYearDropdownOpen(false);
                                                        }}
                                                    >
                                                        {year}

                                                        {pickerYear === year && (
                                                            <span className={styles.checkIcon}>✓</span>
                                                        )}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className={styles.monthGrid}>
                                        {monthNames.map(month => {
                                            const period = `${month} ${pickerYear}`;

                                            return (
                                                <button
                                                    type="button"
                                                    key={month}
                                                    className={`${styles.monthButton} ${selectedPeriod === period
                                                        ? styles.monthButtonActive
                                                        : ''
                                                        }`}
                                                    onClick={() => {
                                                        setSelectedPeriod(period);
                                                        setIsPeriodDropdownOpen(false);
                                                        setIsMonthPickerOpen(false);
                                                        setIsYearDropdownOpen(false);
                                                    }}
                                                >
                                                    {month}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Таблиця */}
                <div className={styles.tableContainer}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Дата/пробіг</th>
                                <th>Категорія</th>
                                <th>Опис робіт</th>
                                <th>СТО</th>
                                <th>Запчастини</th>
                                <th>Роботи</th>
                                <th>Загальна сума</th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredLogs.map(log => (
                                <tr
                                    key={log.id}
                                    className={styles.clickableRow}
                                    onClick={() => setSelectedServiceLog(log)}
                                    tabIndex={0}
                                    aria-label={`Переглянути запис ТО від ${displayDate(log.date)}`}
                                    onKeyDown={event => {
                                        if (event.key === 'Enter' || event.key === ' ') {
                                            event.preventDefault();
                                            setSelectedServiceLog(log);
                                        }
                                    }}
                                >
                                    <td>
                                        <div className={styles.dateText}>
                                            {displayDate(log.date)}
                                        </div>

                                        <div className={styles.mileageText}>
                                            {formatNumber(log.mileage)} км
                                        </div>
                                    </td>

                                    <td>{categoryLabels[log.category]}</td>

                                    <td className={styles.descriptionCell}>
                                        {log.description || '–'}
                                    </td>

                                    <td>{log.service_location || '–'}</td>

                                    <td>
                                        {formatNumber(log.parts_cost)} грн
                                    </td>

                                    <td>
                                        {formatNumber(log.labor_cost)} грн
                                    </td>

                                    <td className={styles.totalCell}>
                                        {formatNumber(log.total_cost)} грн
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Стани сторінки */}
                {!selectedCar ? (
                    <div className={styles.emptyState}>
                        <CarFront size={32} />

                        <h3>
                            {cars.length
                                ? 'Оберіть автомобіль'
                                : 'Автомобілів ще немає'}
                        </h3>

                        <p>
                            {cars.length
                                ? 'Оберіть автомобіль для перегляду історії.'
                                : 'Спочатку додайте автомобіль у гаражі, щоб вести історію обслуговування та контролювати витрати на сервіс.'}
                        </p>
                    </div>
                ) : isDataLoading ? (
                    <div className={styles.emptyState}>
                        <p>Завантаження історії обслуговування...</p>
                    </div>
                ) : currentError ? (
                    <div className={styles.emptyState} role="alert">
                        <SearchX size={32} />
                        <h3>{currentError}</h3>

                        <button
                            type="button"
                            className={styles.actionButton}
                            onClick={() => setReloadKey(key => key + 1)}
                        >
                            Спробувати ще раз
                        </button>
                    </div>
                ) : !hasLogs ? (
                    <div className={styles.emptyState}>
                        <Wrench size={32} />

                        <h3>Записів обслуговування ще немає</h3>

                        <p>
                            Додайте перший запис ТО, щоб зберігати історію
                            обслуговування та контролювати витрати на автомобіль.
                        </p>
                    </div>
                ) : !filteredLogs.length ? (
                    <div className={styles.emptyState}>
                        <SearchX size={32} />

                        <h3>Нічого не знайдено</h3>

                        <p>
                            За вашим запитом записів обслуговування немає.
                            Спробуйте змінити пошук або період.
                        </p>
                    </div>
                ) : null}
            </div>

            {/* Модальне вікно додавання запису ТО */}
            {isAddModalOpen && (
                <AddServiceModal
                    mode="create"
                    cars={cars}
                    selectedCarId={selectedCarId}
                    onClose={() => setIsAddModalOpen(false)}
                    onSave={handleAddService}
                />
            )}

            {/* Модальне вікно деталей обслуговування */}
            {selectedServiceLog && selectedCar &&
                selectedServiceLog.vehicle_id === selectedCar.id && (
                    <ServiceDetailsModal
                        serviceLog={selectedServiceLog}
                        vehicle={selectedCar}
                        onClose={() => setSelectedServiceLog(null)}
                        onEdit={() => {
                            setEditingServiceLog(selectedServiceLog);
                            setSelectedServiceLog(null);
                        }}
                    />
                )}


            {/* Модальне вікно редагування запису ТО */}
            {editingServiceLog && (
                <AddServiceModal
                    key={editingServiceLog.id}
                    mode="edit"
                    cars={cars}
                    selectedCarId={editingServiceLog.vehicle_id}
                    serviceLog={editingServiceLog}
                    onClose={() => setEditingServiceLog(null)}
                    onSave={handleEditService}
                />
            )}

        </div>
    );
};
