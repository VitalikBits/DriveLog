import { useState, useRef, useEffect } from 'react';
import type { FormEvent } from 'react';
import styles from './AddServiceModal.module.css';
import { fuelService } from '../../services/fuelService';
import { serviceService } from '../../services/serviceService';

import type { Vehicle } from '../../types/vehicle.types';

import type {
  ServiceCategory,
  ServiceLog,
  CreateServiceLogPayload,
  UpdateServiceLogPayload,
} from '../../types/service.types';

// Категорії відповідно до API
const categories: {
  value: ServiceCategory;
  label: string;
}[] = [
    { value: 'OIL', label: 'Олива' },
    { value: 'BRAKES', label: 'Гальма' },
    { value: 'SUSPENSION', label: 'Підвіска' },
    { value: 'PARTS', label: 'Запчастини' },
    { value: 'LABOR', label: 'Роботи' },
    { value: 'OTHER', label: 'Інше' },
  ];

// Назви місяців для календаря
const monthNames = [
  'Січень', 'Лютий', 'Березень',
  'Квітень', 'Травень', 'Червень',
  'Липень', 'Серпень', 'Вересень',
  'Жовтень', 'Листопад', 'Грудень',
];

interface BaseModalProps {
  cars: Vehicle[];
  selectedCarId: string | null;
  onClose: () => void;
}

// Режим додавання
interface CreateModalProps extends BaseModalProps {
  mode: 'create';
  onSave: (
    vehicleId: string,
    data: CreateServiceLogPayload
  ) => Promise<void>;
}

// Режим редагування
interface EditModalProps extends BaseModalProps {
  mode: 'edit';
  serviceLog: ServiceLog;
  onSave: (
    vehicleId: string,
    logId: string,
    data: UpdateServiceLogPayload
  ) => Promise<void>;
}

type AddServiceModalProps =
  | CreateModalProps
  | EditModalProps;

// Формат дати для API без зміщення часового поясу
const formatISODate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(
    date.getMonth() + 1
  ).padStart(2, '0');
  const day = String(
    date.getDate()
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

// Перетворення дати для відображення
const formatDisplayDate = (date: string) =>
  date.split('-').reverse().join('.');

// Форматування чисел
const formatNumber = (value: number) =>
  value.toLocaleString('uk-UA', {
    maximumFractionDigits: 2,
  });

// Перетворення грошового значення
const parseMoney = (value: string) =>
  Number(value.trim().replace(',', '.'));

type MileageRecord = { date: string; mileage: number };

// Найновіша дата у спільній історії автомобіля
const getLatestRecordDate = (records: MileageRecord[]) =>
  records.reduce((latest, record) => {
    const recordDate = record.date.slice(0, 10);
    return recordDate > latest ? recordDate : latest;
  }, '');

const getRecordDateError = (records: MileageRecord[], date: string) => {
  const latest = getLatestRecordDate(records);
  return latest && date < latest
    ? `Дата не може бути ранішою за дату останнього запису ТО (${formatDisplayDate(latest)}).`
    : '';
};

const getMileageError = (value: string, currentMileage?: number) => {
  const text = value.trim();
  const number = Number(text);
  if (!text) return 'Вкажіть пробіг';
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(number) || number < 0)
    return 'Введіть ціле невід’ємне число';
  if (number > 2000000)
    return 'Максимальний пробіг — 2 000 000 км';
  if (currentMileage !== undefined && number < currentMileage)
    return `Пробіг не може бути меншим за поточний (${formatNumber(currentMileage)} км)`;
  return '';
};

const getChronologyError = (history: MileageRecord[], date: string, mileage: number) => {
  const conflict = history.find(log => {
    const logDate = log.date.slice(0, 10);
    return (logDate < date && log.mileage > mileage) ||
      (logDate > date && log.mileage < mileage);
  });
  return conflict
    ? `Пробіг суперечить запису від ${formatDisplayDate(conflict.date.slice(0, 10))} (${formatNumber(conflict.mileage)} км).`
    : '';
};

export const AddServiceModal = (
  props: AddServiceModalProps
) => {
  const { cars, selectedCarId, onClose } = props;

  const isEdit = props.mode === 'edit';

  const editingLog =
    props.mode === 'edit'
      ? props.serviceLog
      : null;

  // Основні поля форми
  const [vehicleId, setVehicleId] = useState(
    editingLog?.vehicle_id ??
    cars.find(car => car.id === selectedCarId)?.id ??
    cars[0]?.id ??
    ''
  );

  const [date, setDate] = useState(
    editingLog?.date ?? formatISODate(new Date())
  );

  const [category, setCategory] = useState<
    ServiceCategory | ''
  >(editingLog?.category ?? '');

  const [mileage, setMileage] = useState(
    editingLog ? String(editingLog.mileage) : ''
  );

  const [description, setDescription] = useState(
    editingLog?.description ?? ''
  );

  const [serviceLocation, setServiceLocation] =
    useState(editingLog?.service_location ?? '');

  const [partsCost, setPartsCost] = useState(
    editingLog ? String(editingLog.parts_cost) : ''
  );

  const [laborCost, setLaborCost] = useState(
    editingLog ? String(editingLog.labor_cost) : ''
  );

  const [resetsMaintenance, setResetsMaintenance] =
    useState(
      editingLog?.resets_maintenance_interval ?? false
    );

  // Випадаючі списки та календар
  const [openDropdown, setOpenDropdown] = useState<
    'car' | 'category' | 'calendar' | null
  >(null);

  const [calendarDate, setCalendarDate] = useState(
    new Date(`${date}T00:00:00`)
  );

  const [calendarMenu, setCalendarMenu] = useState<'month' | 'year' | null>(null);
  useEffect(() => { setCalendarMenu(null); }, [openDropdown, vehicleId]);

  // Помилки та стан збереження
  const [errors, setErrors] = useState<
    Record<string, string>
  >({});

  const [isSaving, setIsSaving] = useState(false);

  const savingRef = useRef(false);

  // Вибраний автомобіль визначаємо за ID
  const selectedCar = cars.find(
    car => car.id === vehicleId
  );

  const [history, setHistory] = useState<{
    vehicleId: string;
    records: MileageRecord[];
    serviceRecords: MileageRecord[];
  } | null>(null);
  const [historyFailedId, setHistoryFailedId] = useState<string | null>(null);
  const [mileageTouched, setMileageTouched] = useState(false);

  useEffect(() => {
    if (isEdit || !vehicleId) return;
    let cancelled = false;
    setHistory(null);
    setHistoryFailedId(null);
    Promise.all([
      fuelService.getFuelLogs(vehicleId),
      serviceService.getServiceLogs(vehicleId),
    ]).then(([fuelLogs, serviceLogs]) => {
      if (!cancelled) setHistory({ vehicleId, records: [...fuelLogs, ...serviceLogs], serviceRecords: serviceLogs });
    }).catch(error => {
      if (!cancelled) {
        console.error('Помилка завантаження історії пробігу:', error);
        setHistoryFailedId(vehicleId);
      }
    });
    return () => { cancelled = true; };
  }, [isEdit, vehicleId]);

  const currentHistory = history?.vehicleId === vehicleId ? history.serviceRecords : null;
  const earliestDate = !isEdit && currentHistory ? getLatestRecordDate(currentHistory) : '';
  const liveDateError = !isEdit && currentHistory ? getRecordDateError(currentHistory, date) : '';
  const displayedDateError = errors.date || liveDateError;

  const liveMileageError = !isEdit && mileageTouched && mileage.trim()
    ? getMileageError(mileage, selectedCar?.current_mileage) ||
    (history?.vehicleId === vehicleId
      ? getChronologyError(history.records, date, Number(mileage)) : '')
    : '';
  const displayedMileageError = errors.mileage || liveMileageError;

  const isElectric =
    selectedCar?.fuel_type === 'ELECTRIC';

  const selectedCategory = categories.find(
    item => item.value === category
  );

  // Автоматичний розрахунок загальної суми
  const partsValue = parseMoney(partsCost);
  const laborValue = parseMoney(laborCost);

  const totalCost =
    Math.round(
      (
        (Number.isFinite(partsValue) && partsValue >= 0
          ? partsValue : 0) +
        (Number.isFinite(laborValue) && laborValue >= 0
          ? laborValue : 0)
      ) * 100
    ) / 100;

  // Очищення помилки конкретного поля
  const clearError = (field: string) => {
    setErrors(prev => {
      const next = { ...prev };
      delete next[field];
      delete next.submit;
      return next;
    });
  };

  // Відкриття лише одного випадаючого списку
  const toggleDropdown = (
    dropdown: 'car' | 'category' | 'calendar'
  ) => {
    setOpenDropdown(prev =>
      prev === dropdown ? null : dropdown
    );
  };

  // Зміна автомобіля
  const handleVehicleChange = (id: string) => {
    setVehicleId(id);
    setMileage('');
    setMileageTouched(false);
    if (id !== vehicleId) {
      setHistory(null);
      setHistoryFailedId(null);
    }
    setOpenDropdown(null);

    // Очищення всіх помилок при зміні автомобіля
    setErrors({});
  };

  // Закриття форми
  const handleClose = () => {
    if (savingRef.current) return;
    onClose();
  };

  // Перевірка вартості
  const validateMoney = (value: string) => {
    const normalized = value.trim().replace(',', '.');

    if (!normalized) {
      return 'Вкажіть вартість';
    }

    const number = Number(normalized);

    if (!Number.isFinite(number)) {
      return 'Введіть коректне число';
    }

    if (number < 0) {
      return "Значення не може бути від'ємним";
    }

    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
      return 'Допускається до 2 знаків після коми';
    }

    if (number > 9999999999.99) {
      return 'Перевищено допустиму суму';
    }

    return '';
  };

  // Валідація форми
  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!selectedCar) {
      newErrors.vehicleId = 'Оберіть автомобіль';
    }

    if (!isEdit) {
      // Перевірка дати
      const parsedDate = new Date(
        `${date}T00:00:00`
      );

      if (
        !date ||
        Number.isNaN(parsedDate.getTime()) ||
        formatISODate(parsedDate) !== date
      ) {
        newErrors.date = 'Оберіть коректну дату';
      } else if (
        date > formatISODate(new Date())
      ) {
        newErrors.date =
          'Дата не може бути у майбутньому';
      }

      // Перевірка пробігу
      const mileageError = getMileageError(mileage, selectedCar?.current_mileage);
      if (mileageError) newErrors.mileage = mileageError;

    }

    // Перевірка категорії
    if (!category) {
      newErrors.category = 'Оберіть категорію';
    }

    // Перевірка опису
    if (!description.trim()) {
      newErrors.description =
        'Вкажіть опис виконаних робіт';
    } else if (description.length > 10000) {
      newErrors.description =
        'Максимум 10 000 символів';
    }

    // Перевірка місця обслуговування
    if (serviceLocation.length > 255) {
      newErrors.serviceLocation =
        'Максимум 255 символів';
    }

    // Перевірка вартості
    const partsError = validateMoney(partsCost);
    const laborError = validateMoney(laborCost);

    if (partsError) {
      newErrors.partsCost = partsError;
    }

    if (laborError) {
      newErrors.laborCost = laborError;
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Збереження запису
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (savingRef.current) return;

    setOpenDropdown(null);

    if (!validate() || !category) return;

    savingRef.current = true;
    setIsSaving(true);

    // Спільні поля для створення та редагування
    const commonData = {
      category,
      description: description.trim(),
      service_location:
        serviceLocation.trim() || null,
      parts_cost: parseMoney(partsCost),
      labor_cost: parseMoney(laborCost),
      resets_maintenance_interval:
        resetsMaintenance,
    };

    try {
      if (props.mode === 'edit') {
        // Дату та пробіг не передаємо при PATCH
        await props.onSave(
          vehicleId,
          props.serviceLog.id,
          commonData
        );
      } else {
        // Перевіряємо актуальну історію вибраного автомобіля
        const history = await Promise.all([
          fuelService.getFuelLogs(vehicleId),
          serviceService.getServiceLogs(vehicleId),
        ]).catch(error => {
          console.error('Помилка перевірки історії:', error);
          return null;
        });

        if (!history) {
          setErrors(prev => ({
            ...prev,
            submit: 'Не вдалося перевірити історію пробігу. Спробуйте ще раз.',
          }));
          return;
        }

        const [fuelLogs, serviceLogs] = history;
        const records = [...fuelLogs, ...serviceLogs];
        setHistory({ vehicleId, records, serviceRecords: serviceLogs });
        const dateError = getRecordDateError(serviceLogs, date);
        if (dateError) {
          setErrors(prev => ({ ...prev, date: dateError }));
          return;
        }
        const mileageNumber = Number(mileage);
        const chronologyError = getChronologyError(records, date, mileageNumber);
        if (chronologyError) {
          setErrors(prev => ({ ...prev, mileage: chronologyError }));
          return;
        }

        // Підтвердження після всіх перевірок, перед POST-запитом
        const confirmed = window.confirm(
          `Ви впевнені, що хочете зберегти цей запис ТО?\n\n` +
          `Автомобіль: ${selectedCar?.brand ?? ''} ${selectedCar?.model ?? ''}\n` +
          `Дата: ${formatDisplayDate(date)}\n` +
          `Пробіг: ${formatNumber(mileageNumber)} км\n` +
          `Загальна сума: ${formatNumber(totalCost)} грн\n\n` +
          'Після збереження дату та пробіг неможливо буде змінити, а запис — видалити.'
        );
        if (!confirmed) return;

        // Повний payload для POST
        await props.onSave(vehicleId, {
          ...commonData,
          date,
          mileage: Number(mileage),
        });
      }

      onClose();

    } catch (error) {
      console.error(
        'Помилка збереження запису ТО:',
        error
      );

      setErrors(prev => ({
        ...prev,
        submit:
          'Не вдалося підтвердити збереження. ' +
          'Перевірте історію перед повторною спробою.',
      }));
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  // Дані календаря
  const now = new Date();
  const currentYear = now.getFullYear();
  const years = Array.from(new Set([
    currentYear,
    ...(currentHistory ?? []).map(log => Number(log.date.slice(0, 4))),
  ])).filter(year => Number.isInteger(year) && year > 0 && year <= currentYear)
    .sort((a, b) => b - a);
  const availableMonths = monthNames.map((_, index) => index);
  const calendarYear = years.includes(calendarDate.getFullYear())
    ? calendarDate.getFullYear() : currentYear;
  const calendarMonth = calendarDate.getMonth();

  const firstDayIndex = (
    new Date(calendarYear, calendarMonth, 1)
      .getDay() + 6
  ) % 7;

  const daysInMonth = new Date(
    calendarYear,
    calendarMonth + 1,
    0
  ).getDate();

  const today = formatISODate(new Date());

  return (
    <div
      className={styles.overlay}
      onClick={handleClose}
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-modal-title"
        onClick={event => {
          event.stopPropagation();
          setOpenDropdown(null);
        }}
      >
        {/* Заголовок */}
        <div className={styles.header}>
          <h2
            id="service-modal-title"
            className={styles.title}
          >
            {isEdit
              ? 'Редагувати запис ТО'
              : 'Додати запис ТО'}
          </h2>

          <button
            type="button"
            className={styles.closeButton}
            onClick={handleClose}
            disabled={isSaving}
            aria-label="Закрити"
          >
            ✕
          </button>
        </div>

        <form
          className={styles.form}
          onSubmit={handleSubmit}
          noValidate
        >
          <fieldset
            className={styles.fields}
            disabled={isSaving}
          >
            <div className={styles.grid}>

              {/* 1. Автомобіль */}
              <div className={styles.fieldGroup}>
                <label
                  className={styles.label}
                  htmlFor="service-car"
                >
                  Автомобіль
                  <span className={styles.required}>*</span>
                </label>

                <div className={styles.selectWrapper}>
                  <button
                    id="service-car"
                    type="button"
                    disabled={isEdit}
                    aria-expanded={openDropdown === 'car'}
                    className={`${styles.customSelectBtn}
                      ${errors.vehicleId
                        ? styles.inputError : ''}`}
                    onClick={event => {
                      event.stopPropagation();
                      toggleDropdown('car');
                    }}
                  >
                    <span>
                      {selectedCar
                        ? `${selectedCar.brand} ${selectedCar.model}`
                        : 'Оберіть автомобіль'}
                    </span>

                    <span className={styles.selectArrow} />
                  </button>

                  {openDropdown === 'car' && (
                    <div className={styles.dropdownMenu}>
                      {cars.map(car => (
                        <button
                          type="button"
                          key={car.id}
                          className={`${styles.dropdownItem}
                            ${vehicleId === car.id
                              ? styles.dropdownItemActive : ''}`}
                          onClick={() =>
                            handleVehicleChange(car.id)
                          }
                        >
                          <span>
                            {car.brand} {car.model}
                          </span>

                          {vehicleId === car.id && (
                            <span className={styles.checkIcon}>
                              ✓
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {errors.vehicleId && (
                  <span className={styles.errorText}>
                    {errors.vehicleId}
                  </span>
                )}
              </div>

              {/* 2. Дата */}
              <div className={styles.fieldGroup}>
                <label
                  className={styles.label}
                  htmlFor="service-date"
                >
                  Дата
                  <span className={styles.required}>*</span>
                </label>

                <div className={styles.selectWrapper}>
                  <button
                    id="service-date"
                    type="button"
                    disabled={isEdit}
                    aria-expanded={openDropdown === 'calendar'}
                    className={`${styles.customSelectBtn}
                      ${displayedDateError
                        ? styles.inputError : ''}`}
                    onClick={event => {
                      event.stopPropagation();
                      toggleDropdown('calendar');
                    }}
                  >
                    <span>{formatDisplayDate(date)}</span>

                    <svg
                      className={styles.calendarIcon}
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <rect
                        x="3" y="4"
                        width="18" height="18"
                        rx="2"
                      />
                      <path d="M16 2v4M8 2v4M3 10h18" />
                    </svg>
                  </button>

                  {openDropdown === 'calendar' && (
                    <div
                      className={styles.calendarDropdown}
                      onClick={event =>
                        event.stopPropagation()
                      }
                    >
                      <div className={styles.calendarHeader}>
                        {(['month', 'year'] as const).map(kind => (
                          <div key={kind} style={{ position: 'relative' }}>
                            <button type="button" aria-label={kind === 'month' ? 'Місяць' : 'Рік'}
                              aria-expanded={calendarMenu === kind}
                              onClick={() => setCalendarMenu(prev => prev === kind ? null : kind)}
                              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', border: '1px solid #e2e8f0', borderRadius: 8, background: '#fff', color: '#1a1515', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                              {kind === 'month' ? monthNames[calendarMonth] : calendarYear}
                              <span className={styles.selectArrow} />
                            </button>
                            {calendarMenu === kind && (
                              <div className={styles.dropdownMenu} style={{ position: 'absolute', top: 'calc(100% + 4px)', left: kind === 'month' ? 0 : 'auto', right: kind === 'year' ? 0 : 'auto', width: kind === 'month' ? 140 : 100, maxHeight: 160, overflowY: 'auto', zIndex: 120 }}>
                                {(kind === 'month' ? availableMonths : years).map(value => {
                                  const active = value === (kind === 'month' ? calendarMonth : calendarYear);
                                  return <button type="button" key={value} className={`${styles.dropdownItem} ${active ? styles.dropdownItemActive : ''}`} onClick={() => {
                                    const year = kind === 'year' ? value : calendarYear;
                                    const month = kind === 'month' ? value : calendarMonth;
                                    setCalendarDate(new Date(year, month, 1));
                                    setCalendarMenu(null);
                                  }}><span>{kind === 'month' ? monthNames[value] : value}</span>{active && <span className={styles.checkIcon}>✓</span>}</button>;
                                })}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {!isEdit && earliestDate && (
                        <div style={{ fontSize: '12px', color: '#64748b', margin: '0 0 8px', textAlign: 'center' }}>
                          Доступно з {formatDisplayDate(earliestDate)}
                        </div>
                      )}
                      {!isEdit && vehicleId && !currentHistory && (
                        <div role="status" style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>
                          {historyFailedId === vehicleId
                            ? 'Історія недоступна. Перевіримо при збереженні.'
                            : 'Перевіряємо доступні дати...'}
                        </div>
                      )}

                      <div className={styles.calendarGrid}>
                        {[
                          'Пн', 'Вт', 'Ср', 'Чт',
                          'Пт', 'Сб', 'Нд',
                        ].map(day => (
                          <span
                            key={day}
                            className={styles.calendarDayHead}
                          >
                            {day}
                          </span>
                        ))}

                        {Array.from(
                          { length: firstDayIndex },
                          (_, index) => (
                            <span key={`empty-${index}`} />
                          )
                        )}

                        {Array.from(
                          { length: daysInMonth },
                          (_, index) => {
                            const day = index + 1;

                            const cellDate = formatISODate(
                              new Date(
                                calendarYear,
                                calendarMonth,
                                day
                              )
                            );

                            return (
                              <button
                                type="button"
                                key={day}
                                disabled={cellDate > today || (!!earliestDate && cellDate < earliestDate)}
                                aria-pressed={cellDate === date}
                                className={`${styles.calendarDayCell}
                                  ${cellDate === date
                                    ? styles.calendarDayActive : ''}`}
                                onClick={() => {
                                  setDate(cellDate);
                                  setOpenDropdown(null);
                                  clearError('date');
                                  clearError('mileage');
                                }}
                              >
                                {day}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {displayedDateError && (
                  <span className={styles.errorText} role="alert">
                    {displayedDateError}
                  </span>
                )}
              </div>

              {/* 3. Категорія */}
              <div className={styles.fieldGroup}>
                <label
                  className={styles.label}
                  htmlFor="service-category"
                >
                  Категорія
                  <span className={styles.required}>*</span>
                </label>

                <div className={styles.selectWrapper}>
                  <button
                    id="service-category"
                    type="button"
                    aria-expanded={openDropdown === 'category'}
                    className={`${styles.customSelectBtn}
                      ${errors.category
                        ? styles.inputError : ''}`}
                    onClick={event => {
                      event.stopPropagation();
                      toggleDropdown('category');
                    }}
                  >
                    <span className={
                      !category ? styles.placeholder : ''
                    }>
                      {selectedCategory?.label ??
                        'Оберіть категорію'}
                    </span>

                    <span className={styles.selectArrow} />
                  </button>

                  {openDropdown === 'category' && (
                    <div className={styles.dropdownMenu}>
                      {categories.map(item => (
                        <button
                          type="button"
                          key={item.value}
                          className={`${styles.dropdownItem}
                            ${category === item.value
                              ? styles.dropdownItemActive : ''}`}
                          onClick={() => {
                            setCategory(item.value);
                            setOpenDropdown(null);
                            clearError('category');
                          }}
                        >
                          <span>{item.label}</span>

                          {category === item.value && (
                            <span className={styles.checkIcon}>
                              ✓
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {errors.category && (
                  <span className={styles.errorText}>
                    {errors.category}
                  </span>
                )}
              </div>

              {/* 4. Пробіг */}
              <div className={styles.fieldGroup}>
                <label
                  className={styles.label}
                  htmlFor="service-mileage"
                >
                  Пробіг, км
                  <span className={styles.required}>*</span>
                </label>

                <input
                  id="service-mileage"
                  type="text"
                  inputMode="numeric"
                  disabled={isEdit}
                  placeholder={
                    selectedCar
                      ? String(selectedCar.current_mileage)
                      : 'Наприклад, 45200'
                  }
                  className={`${styles.input}
                    ${displayedMileageError
                      ? styles.inputError : ''}`}
                  value={mileage}
                  onChange={event => {
                    setMileage(event.target.value);
                    setMileageTouched(true);
                    clearError('mileage');
                  }}
                />

                {!isEdit && mileageTouched && mileage.trim() && !displayedMileageError && history?.vehicleId !== vehicleId && (
                  <span role="status">
                    {historyFailedId === vehicleId
                      ? 'Історія недоступна. Повторимо перевірку при збереженні.'
                      : 'Перевіряємо історію пробігу...'}
                  </span>
                )}
                {displayedMileageError && (
                  <span className={styles.errorText}>
                    {displayedMileageError}
                  </span>
                )}
              </div>

              {/* 5. Опис виконаних робіт */}
              <div className={`${styles.fieldGroup}
                ${styles.fullWidthField}`}
              >
                <label
                  className={styles.label}
                  htmlFor="service-description"
                >
                  Опис виконаних робіт
                  <span className={styles.required}>*</span>
                </label>

                <textarea
                  id="service-description"
                  rows={3}
                  maxLength={10000}
                  placeholder={
                    isElectric
                      ? 'Наприклад, діагностика батареї та заміна салонного фільтра...'
                      : 'Наприклад, заміна моторної оливи та фільтрів...'
                  }
                  className={`${styles.input}
                    ${styles.textarea}
                    ${errors.description
                      ? styles.inputError : ''}`}
                  value={description}
                  onChange={event => {
                    setDescription(event.target.value);
                    clearError('description');
                  }}
                />

                {errors.description && (
                  <span className={styles.errorText}>
                    {errors.description}
                  </span>
                )}
              </div>

              {/* 6. Місце обслуговування */}
              <div className={`${styles.fieldGroup}
                ${styles.fullWidthField}`}
              >
                <label
                  className={styles.label}
                  htmlFor="service-location"
                >
                  СТО / місце обслуговування
                </label>

                <input
                  id="service-location"
                  type="text"
                  maxLength={255}
                  placeholder="Наприклад, Bosch Service"
                  className={`${styles.input}
                    ${errors.serviceLocation
                      ? styles.inputError : ''}`}
                  value={serviceLocation}
                  onChange={event => {
                    setServiceLocation(event.target.value);
                    clearError('serviceLocation');
                  }}
                />

                {errors.serviceLocation && (
                  <span className={styles.errorText}>
                    {errors.serviceLocation}
                  </span>
                )}
              </div>

              {/* 7. Вартість запчастин */}
              <div className={styles.fieldGroup}>
                <label
                  className={styles.label}
                  htmlFor="service-parts"
                >
                  Вартість запчастин, грн
                  <span className={styles.required}>*</span>
                </label>

                <input
                  id="service-parts"
                  type="text"
                  inputMode="decimal"
                  placeholder="Наприклад, 1800"
                  className={`${styles.input}
                    ${errors.partsCost
                      ? styles.inputError : ''}`}
                  value={partsCost}
                  onChange={event => {
                    setPartsCost(event.target.value);
                    clearError('partsCost');
                  }}
                />

                {errors.partsCost && (
                  <span className={styles.errorText}>
                    {errors.partsCost}
                  </span>
                )}
              </div>

              {/* 8. Вартість робіт */}
              <div className={styles.fieldGroup}>
                <label
                  className={styles.label}
                  htmlFor="service-labor"
                >
                  Вартість робіт, грн
                  <span className={styles.required}>*</span>
                </label>

                <input
                  id="service-labor"
                  type="text"
                  inputMode="decimal"
                  placeholder="Наприклад, 700"
                  className={`${styles.input}
                    ${errors.laborCost
                      ? styles.inputError : ''}`}
                  value={laborCost}
                  onChange={event => {
                    setLaborCost(event.target.value);
                    clearError('laborCost');
                  }}
                />

                {errors.laborCost && (
                  <span className={styles.errorText}>
                    {errors.laborCost}
                  </span>
                )}
              </div>

              {/* 9. Загальна сума */}
              <div className={`${styles.totalBox}
                ${styles.fullWidthField}`}
              >
                <span className={styles.totalLabel}>
                  Загальна сума
                </span>

                <span
                  className={styles.totalValue}
                  aria-live="polite"
                >
                  {formatNumber(totalCost)} грн
                </span>
              </div>

              {/* 10. Скидання інтервалу ТО */}
              <div className={styles.fullWidthField}>
                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={resetsMaintenance}
                    onChange={event =>
                      setResetsMaintenance(
                        event.target.checked
                      )
                    }
                  />

                  <span className={styles.checkboxContent}>
                    <span className={styles.checkboxTitle}>
                      Скинути інтервал ТО
                    </span>

                    <span className={styles.checkboxHint}>
                      Наступне ТО розраховуватиметься
                      від пробігу цього запису.
                    </span>
                  </span>
                </label>
              </div>

            </div>
          </fieldset>

          {/* Помилка збереження */}
          {errors.submit && (
            <div
              className={styles.submitError}
              role="alert"
            >
              {errors.submit}
            </div>
          )}

          <div className={styles.divider} />

          {/* Кнопки */}
          <div className={styles.footer}>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={handleClose}
              disabled={isSaving}
            >
              Скасувати
            </button>

            <button
              type="submit"
              className={styles.submitButton}
              disabled={isSaving}
            >
              {isSaving
                ? 'Збереження...'
                : isEdit
                  ? 'Зберегти зміни'
                  : 'Зберегти запис ТО'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
