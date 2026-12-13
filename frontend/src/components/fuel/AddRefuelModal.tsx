import React, { useState, useEffect } from 'react';
import styles from './AddRefuelModal.module.css';
import { fuelService } from '../../services/fuelService';
import { serviceService } from '../../services/serviceService';

export interface RefuelData {
  vehicleId: string;
  date: string;
  station: string;
  fuelType: string;
  volume: string;
  price: string;
  totalSum: string;
  mileage: string;
  isFullTank: boolean;
}


interface CarOption {
  id: number | string;
  brand?: string;
  model?: string;
  name?: string;
  fuelType?: string;
  fuel_type?: string;
  current_mileage?: number;
  initial_mileage?: number;
}


interface AddRefuelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddRefuel: (data: RefuelData) => Promise<void>;
  maxCurrentMileage?: number;
  initialCarName?: string;
  refuelList?: RefuelData[];
  cars?: CarOption[]; // Приймаємо реальні машини з гаража
  onVehicleChange?: (vehicleId: string) => void;
  isHistoryLoading?: boolean;
  historyLoadError?: boolean;
  historyVehicleId?: string | null;
}

const popularStations = [
  'ОККО', 'WOG', 'UKRNAFTA', 'UPG', 'SOCAR', 'AMIC',
];

const popularChargingStations = [
  'ТОКА', 'AutoEnterprise', 'WOG CHARGE', 'OKKO Charge', 'ECOFACTOR', 'GO TO-U',
];

const stationFuelMap: { [key: string]: string[] } = {
  'ОККО': ['100 Pulls', 'ДП Pulls', 'ДП Євро', '95 Pulls', '95 Євро', 'ГАЗ'],
  'WOG': ['ДП Євро5', 'ДП Mustang+', '95 Євро5-E10', '95 Mustang Євро5-E10', '100 Mustang Євро5-EO', 'ГАЗ'],
  'UKRNAFTA': ['Бензин А-95 преміум', 'Бензин А-95', 'Бензин А-92', 'Дизельне паливо', 'Газ автомобільний'],
  'UPG': ['upg100', 'upg95', 'A-95', 'upgDIESEL', 'EURO DIESEL', 'ГАЗ'],
  'SOCAR': ['NANO 100', 'Diesel Nano Extro', 'NANO ДП', 'NANO 95', 'Бензин А-95'],
  'AMIC': ['Бензин А-95 преміум', 'Бензин А-95', 'Дизельне паливо', 'Газ автомобільний'],
  'Загальний список': ['95 Євро', 'ДП Євро', 'ГАЗ', 'Бензин А-95']
};

const stationPricesMap: { [station: string]: { [fuel: string]: string } } = {
  'ОККО': {
    '100 Pulls': '102.90',
    'ДП Pulls': '109.90',
    'ДП Євро': '106.90',
    '95 Pulls': '95.90',
    '95 Євро': '92.90',
    'ГАЗ': '60.90'
  },
  'WOG': {
    'ДП Євро5': '106.90',
    'ДП Mustang+': '109.90',
    '95 Євро5-E10': '92.90',
    '95 Mustang Євро5-E10': '95.90',
    '100 Mustang Євро5-EO': '102.90',
    'ГАЗ': '59.90'
  },
  'UKRNAFTA': {
    'Бензин А-95 преміум': '90.90',
    'Бензин А-95': '87.90',
    'Бензин А-92': '85.90',
    'Дизельне паливо': '103.90',
    'Газ автомобільний': '57.90'
  },
  'UPG': {
    'upg100': '100.90',
    'upg95': '91.90',
    'A-95': '88.90',
    'upgDIESEL': '105.90',
    'EURO DIESEL': '102.90',
    'ГАЗ': '58.90'
  },
  'SOCAR': {
    'NANO 100': '105.00',
    'Diesel Nano Extro': '111.00',
    'NANO ДП': '108.00',
    'NANO 95': '98.90',
    'Бензин А-95': '95.90'
  },
  'AMIC': {
    'Бензин А-95 преміум': '92.03',
    'Бензин А-95': '88.98',
    'Дизельне паливо': '103.98',
    'Газ автомобільний': '60.46'
  }
};

const evChargingTypes = [
  'Type 2 (AC)', 'Type 1 (J1772)', 'CCS Combo 2 (DC)', 'CCS Combo 1 (DC)', 'CHAdeMO', 'GB/T DC', 'GB/T AC'
];

export const AddRefuelModal: React.FC<AddRefuelModalProps> = ({
  isOpen,
  onClose,
  onAddRefuel,
  maxCurrentMileage: _maxCurrentMileage = 0,
  initialCarName,
  refuelList = [],
  cars = [],
  onVehicleChange,
  isHistoryLoading = false,
  historyLoadError = false,
  historyVehicleId = null,
}) => {
  const getTodayFormatted = () => {
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const yyyy = today.getFullYear();
    return `${dd}.${mm}.${yyyy}`;
  };

  const userCars = cars.length > 0 ? cars : [
    { id: 1, name: initialCarName || 'Мій автомобіль', fuel_type: 'PETROL' }
  ];

  const getActiveCarName = () => {
    if (initialCarName) return initialCarName;
    const first = userCars[0];
    return first.name || `${first.brand || ''} ${first.model || ''}`.trim() || 'Автомобіль';
  };

  const [car, setCar] = useState(getActiveCarName());
  const [dateStr, setDateStr] = useState(getTodayFormatted());
  const [station, setStation] = useState('');
  const [fuelType, setFuelType] = useState('');
  const [volume, setVolume] = useState('');
  const [price, setPrice] = useState('');
  const [isFullTank, setIsFullTank] = useState(false);
  const [totalSum, setTotalSum] = useState('');
  const [mileage, setMileage] = useState('');

  const [isCarDropdownOpen, setIsCarDropdownOpen] = useState(false);
  const [isFuelDropdownOpen, setIsFuelDropdownOpen] = useState(false);
  const [isStationDropdownOpen, setIsStationDropdownOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const [isMonthSelectOpen, setIsMonthSelectOpen] = useState(false);
  const [isYearSelectOpen, setIsYearSelectOpen] = useState(false);

  const [currCalendarDate, setCurrCalendarDate] = useState(new Date());
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSaving, setIsSaving] = useState(false);


  const selectedCarObj = userCars.find(c => {
    const name = c.name || `${c.brand || ''} ${c.model || ''}`.trim();
    return name === car;
  });



  const carFuelType = selectedCarObj ? (selectedCarObj.fuelType || selectedCarObj.fuel_type || '') : '';
  const isElectric = carFuelType.toLowerCase().includes('електро') || carFuelType.toLowerCase().includes('ev') || carFuelType === 'ELECTRIC';

  const resetForm = () => {
    setCar(getActiveCarName());
    setDateStr(getTodayFormatted());
    setStation('');
    setFuelType('');
    setVolume('');
    setPrice('');
    setIsFullTank(false);
    setTotalSum('');
    setMileage('');
    setErrors({});
    setIsCarDropdownOpen(false);
    setIsFuelDropdownOpen(false);
    setIsStationDropdownOpen(false);
    setIsCalendarOpen(false);
    setIsMonthSelectOpen(false);
    setIsYearSelectOpen(false);
    setCurrCalendarDate(new Date());
  };

  useEffect(() => {
    if (isOpen) {
      resetForm();
    }
  }, [isOpen, initialCarName]);

  useEffect(() => {
    if (!isElectric && station.trim() && fuelType) {
      const matchedStationKey = Object.keys(stationPricesMap).find(
        key => key.toLowerCase() === station.trim().toLowerCase()
      );
      if (matchedStationKey && stationPricesMap[matchedStationKey][fuelType]) {
        setPrice(stationPricesMap[matchedStationKey][fuelType]);
        clearFieldError('price');
      }
    } else if (isElectric && fuelType) {
      if (fuelType.includes('DC') || fuelType.includes('CHAdeMO')) {
        setPrice('15.00');
      } else {
        setPrice('11.00');
      }
      clearFieldError('price');
    }
  }, [station, fuelType, isElectric]);

  useEffect(() => {
    const volNum = parseFloat(volume);
    const priceNum = parseFloat(price);

    if (volume === '' || price === '') {
      setTotalSum('');
    } else if (!isNaN(volNum) && !isNaN(priceNum) && volNum > 0 && priceNum > 0) {
      setTotalSum((volNum * priceNum).toFixed(2));
      if (errors.totalSum) {
        setErrors(prev => ({ ...prev, totalSum: '' }));
      }
    }
  }, [volume, price]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (isSaving) return;

    resetForm();
    onClose();
  };

  const clearFieldError = (fieldName: string) => {
    if (errors[fieldName]) {
      setErrors(prev => ({ ...prev, [fieldName]: '' }));
    }
  };

  const handleStepValue = (
    value: string,
    setter: (val: string) => void,
    step: number,
    fieldName: string
  ) => {
    const current = parseFloat(value) || 0;
    const updated = Math.max(0, current + step);
    setter(updated === 0 ? '' : updated.toFixed(step < 1 ? 2 : 0));
    clearFieldError(fieldName);
  };

  const getAvailableFuelTypes = () => {
    if (!station.trim()) return [];
    if (isElectric) return evChargingTypes;
    const matchedKey = Object.keys(stationFuelMap).find(
      key => key.toLowerCase() === station.trim().toLowerCase()
    );
    return matchedKey ? stationFuelMap[matchedKey] : stationFuelMap['Загальний список'];
  };

  const currentStationsList = isElectric ? popularChargingStations : popularStations;
  const filteredStations = currentStationsList.filter(s =>
    s.toLowerCase().includes(station.trim().toLowerCase())
  );

  const parseDateStr = (str: string) => {
    const parts = str.split('.');
    if (parts.length !== 3) return new Date(0);
    return new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
  };

  const ownRecords = refuelList.filter(item => item.vehicleId === String(selectedCarObj?.id));
  const latestDate = ownRecords.reduce((latest, item) => Math.max(latest, parseDateStr(item.date).getTime()), 0);

  const validate = () => {
    const newErrors: { [key: string]: string } = {};

    let parsedTargetDate = new Date();
    if (!dateStr.trim()) {
      newErrors.date = "Оберіть дату";
    } else {
      const parts = dateStr.split('.');
      if (!/^\d{2}\.\d{2}\.\d{4}$/.test(dateStr) || parts.length !== 3) {
        newErrors.date = "Формат: ДД.ММ.РРРР";
      } else {
        const dd = parseInt(parts[0], 10);
        const mm = parseInt(parts[1], 10) - 1;
        const yyyy = parseInt(parts[2], 10);
        parsedTargetDate = new Date(yyyy, mm, dd);
        const today = new Date();

        if (isNaN(parsedTargetDate.getTime()) || parsedTargetDate.getDate() !== dd || parsedTargetDate.getMonth() !== mm) {
          newErrors.date = "Неіснуюча дата";
        } else if (parsedTargetDate > today) {
          newErrors.date = "Дата не може бути у майбутньому";
        } else if (parsedTargetDate.getTime() < latestDate) {
          newErrors.date = 'Дата не може бути ранішою за останній запис цього автомобіля';
        }
      }
    }

    if (!station.trim()) {
      newErrors.station = isElectric ? "Вкажіть зарядну станцію" : "Вкажіть АЗС";
    }

    if (!fuelType.trim()) {
      newErrors.fuelType = isElectric ? "Оберіть тип зарядки" : "Оберіть тип пального";
    }


    // Перевірка об'єму пального
    // Перевірка об'єму пального або зарядки
    const maxVolume = isElectric ? 300 : 200;

    if (!volume.trim()) {
      newErrors.volume = "Поле не може бути порожнім";
    } else {
      const volNum = Number(volume);

      if (!Number.isFinite(volNum)) {
        newErrors.volume = "Введіть коректне число";
      } else if (volNum < 0) {
        newErrors.volume = "Значення не може бути від'ємним";
      } else if (volNum === 0) {
        newErrors.volume = "Має бути більше за 0";
      } else if (volNum > maxVolume) {
        newErrors.volume = isElectric
          ? "Максимальний об'єм зарядки — 300 кВт·год"
          : "Максимальний об'єм заправки — 200 л";
      }
    }

    // Перевірка ціни за літр
    if (!price.trim()) {
      newErrors.price = "Поле не може бути порожнім";
    } else {
      const priceNum = Number(price);

      if (!Number.isFinite(priceNum)) {
        newErrors.price = "Введіть коректне число";
      } else if (priceNum < 0) {
        newErrors.price = "Значення не може бути від'ємним";
      } else if (priceNum === 0) {
        newErrors.price = "Має бути більше за 0";
      }
    }

    // Перевірка загальної суми
    if (!totalSum.trim()) {
      newErrors.totalSum = "Поле не може бути порожнім";
    } else {
      const sumNum = Number(totalSum);

      if (!Number.isFinite(sumNum)) {
        newErrors.totalSum = "Введіть коректне число";
      } else if (sumNum < 0) {
        newErrors.totalSum = "Значення не може бути від'ємним";
      } else if (sumNum === 0) {
        newErrors.totalSum = "Має бути більше за 0";
      }
    }

    // Перевірка пробігу
    if (!mileage.trim()) {
      newErrors.mileage = "Поле не може бути порожнім";
    } else {
      const mileageNum = Number(mileage);


      if (!Number.isFinite(mileageNum)) {
        newErrors.mileage = "Введіть коректне число";
      } else if (mileageNum < 0) {
        newErrors.mileage = "Значення не може бути від'ємним";
      } else if (mileageNum === 0) {
        newErrors.mileage = "Має бути більше за 0";
      } else if (!/^\d+$/.test(mileage.trim()) || !Number.isSafeInteger(mileageNum)) {
        newErrors.mileage = "Пробіг має бути цілим числом";
      } else if (mileageNum > 2000000) {
        newErrors.mileage = 'Максимальний пробіг — 2 000 000 км';
      } else if (selectedCarObj?.current_mileage !== undefined && mileageNum < selectedCarObj.current_mileage) {
        newErrors.mileage = `Пробіг не може бути меншим за поточний (${selectedCarObj.current_mileage.toLocaleString('uk-UA')} км)`;
      } else {


        const initialMileage = selectedCarObj?.initial_mileage;

        if (
          initialMileage !== undefined &&
          mileageNum < initialMileage
        ) {
          newErrors.mileage =
            `Пробіг не може бути меншим за початковий (${initialMileage.toLocaleString('uk-UA')} км)`;
        }

        const sortedRefuels = refuelList
          .filter(item => item.vehicleId === String(selectedCarObj?.id))
          .map(item => ({
            ...item,
            parsedDate: parseDateStr(item.date),
            numMileage: parseFloat(String(item.mileage).replace(/\s/g, '')) || 0
          }))
          .sort((a, b) => a.parsedDate.getTime() - b.parsedDate.getTime());

        const previousRecords = sortedRefuels.filter(item => item.parsedDate <= parsedTargetDate);

        if (previousRecords.length > 0) {
          const prev = previousRecords[previousRecords.length - 1];

          if (mileageNum < prev.numMileage) {
            newErrors.mileage =
              `Має бути більшим за пробіг попередньої дати (${prev.numMileage.toLocaleString('uk-UA')} км)`;
          }
        }

        const nextRecords = sortedRefuels.filter(item => item.parsedDate > parsedTargetDate);

        if (nextRecords.length > 0) {
          const next = nextRecords[0];

          if (mileageNum > next.numMileage) {
            newErrors.mileage =
              `Має бути меншим за пробіг наступної дати (${next.numMileage.toLocaleString('uk-UA')} км)`;
          }
        }
      }
    }


    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };



  const handleSubmit = async (e: React.FormEvent) => {

    e.preventDefault();

    if (isSaving) return;


    if (!selectedCarObj || historyVehicleId !== String(selectedCarObj.id)) {
      setErrors(prev => ({
        ...prev,
        submit: 'Зачекайте, поки оновиться історія вибраного автомобіля.'
      }));
      return;
    }


    if (isHistoryLoading || historyLoadError) {
      setErrors(prev => ({
        ...prev,
        submit: historyLoadError
          ? 'Не вдалося завантажити історію заправок. Закрийте форму та спробуйте ще раз.'
          : 'Зачекайте, поки завантажиться історія заправок.'
      }));
      return;
    }

    if (!validate()) return;

    setIsSaving(true);
    setErrors(prev => {
      const next = { ...prev };
      delete next.submit;
      return next;
    });

    try {
      const vehicleId = String(selectedCarObj.id);
      const [fuelLogs, serviceLogs] = await Promise.all([
        fuelService.getFuelLogs(vehicleId),
        serviceService.getServiceLogs(vehicleId),
      ]);
      const isoDate = dateStr.split('.').reverse().join('-');
      if (fuelLogs.some(log => log.date.slice(0, 10) > isoDate)) {
        setErrors(prev => ({ ...prev, date: 'Дата не може бути ранішою за останній запис цього автомобіля' }));
        return;
      }
      const mileageNumber = Number(mileage);
      const conflict = [...fuelLogs, ...serviceLogs].find(log => {
        const logDate = log.date.slice(0, 10);
        return (logDate < isoDate && log.mileage > mileageNumber) ||
          (logDate > isoDate && log.mileage < mileageNumber) ||
          (logDate === isoDate && log.mileage > mileageNumber);
      });
      if (conflict) {
        setErrors(prev => ({ ...prev, mileage: `Пробіг суперечить історії автомобіля (${conflict.mileage.toLocaleString('uk-UA')} км)` }));
        return;
      }
      const confirmed = window.confirm(
        `Ви впевнені, що хочете зберегти цю ${isElectric ? 'зарядку' : 'заправку'}?\n\n` +
        `Дата: ${dateStr}\nПробіг: ${mileageNumber.toLocaleString('uk-UA')} км\n\n` +
        'Після збереження запис неможливо буде редагувати або видалити.'
      );
      if (!confirmed) return;
      await onAddRefuel({
        vehicleId: String(selectedCarObj?.id),
        date: dateStr,
        station: station.trim(),
        fuelType,
        volume,
        price,
        totalSum,
        mileage,
        isFullTank,
      });

      resetForm();
      onClose();
    } catch (error) {
      console.error('Помилка збереження заправки:', error);

      setErrors(prev => ({
        ...prev,
        submit: 'Не вдалося підтвердити збереження. Перевірте історію перед повторною спробою.',
      }));
    } finally {
      setIsSaving(false);
    }
  };



  const monthNames = [
    'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
    'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
  ];

  const currentYear = new Date().getFullYear();
  const yearsList = Array.from(new Set([currentYear, ...ownRecords.map(item => parseDateStr(item.date).getFullYear())])).filter(year => year > 0 && year <= currentYear).sort((a, b) => b - a);

  const renderCalendarDays = () => {
    const year = currCalendarDate.getFullYear();
    const month = currCalendarDate.getMonth();
    const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();

    const days = [];
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(<div key={`empty-${i}`} className={styles.calendarDayCell}></div>);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = new Date(year, month, day);
      const isFuture = cellDate > today || cellDate.getTime() < latestDate;
      const formattedCell = `${String(day).padStart(2, '0')}.${String(month + 1).padStart(2, '0')}.${year}`;
      const isActive = formattedCell === dateStr;

      days.push(
        <div
          key={day}
          className={`${styles.calendarDayCell} ${isActive ? styles.calendarDayActive : ''} ${isFuture ? styles.calendarDayDisabled : ''}`}

          onClick={() => {
            if (!isFuture) {
              setDateStr(formattedCell);
              setIsCalendarOpen(false);
              setErrors(prev => ({
                ...prev,
                date: '',
                mileage: ''
              }));
            }
          }}

        >
          {day}
        </div>
      );
    }

    return days;
  };

  return (
    <div className={styles.overlay} onClick={handleClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>{isElectric ? 'Додати зарядку' : 'Додати заправку'}</h2>
          <button className={styles.closeButton} onClick={handleClose}>✕</button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <fieldset disabled={isSaving} className={styles.formBody} style={{ border: 0, margin: 0, minWidth: 0, pointerEvents: isSaving ? 'none' : undefined }}>
            <div className={styles.grid}>
              {/* 1. Автомобіль */}
              <div className={styles.fieldGroup}>
                <label className={styles.label}>
                  Автомобіль <span className={styles.required}>*</span>
                </label>
                <div
                  className={styles.customSelectBtn}
                  onClick={() => setIsCarDropdownOpen(!isCarDropdownOpen)}
                >
                  <span>{car}</span>
                  <span
                    className={styles.selectArrow}
                    style={{
                      transform: isCarDropdownOpen
                        ? 'rotate(225deg)'
                        : 'rotate(45deg)',
                    }}
                  />
                </div>

                {isCarDropdownOpen && (
                  <div className={styles.dropdownMenu}>
                    {userCars.map((carObj) => {
                      const carName = carObj.name || `${carObj.brand || ''} ${carObj.model || ''}`.trim();
                      return (
                        <div
                          key={carObj.id || carName}
                          className={`${styles.dropdownItem} ${car === carName ? styles.dropdownItemActive : ''}`}
                          onClick={() => {
                            setCar(carName);
                            setMileage('');
                            setErrors({});
                            setDateStr(getTodayFormatted());
                            setCurrCalendarDate(new Date());
                            onVehicleChange?.(String(carObj.id));
                            setFuelType('');
                            setStation('');
                            setPrice('');
                            setIsCarDropdownOpen(false);
                          }}

                        >
                          <span>{carName}</span>
                          {car === carName && <span className={styles.checkIcon}>✓</span>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2. Дата */}
              <div className={styles.fieldGroup}>
                <label className={styles.label}>
                  Дата <span className={styles.required}>*</span>
                </label>
                <div className={styles.dateInputWrapper} onClick={() => setIsCalendarOpen(!isCalendarOpen)}>
                  <input
                    type="text"
                    placeholder="ДД.ММ.РРРР"
                    className={`${styles.input} ${styles.dateInput} ${errors.date ? styles.inputError : ''}`}
                    value={dateStr}

                    onChange={(e) => {
                      setDateStr(e.target.value);
                      setErrors(prev => ({
                        ...prev,
                        date: '',
                        mileage: ''
                      }));
                    }}

                  />
                  <span className={styles.calendarIconBtn}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                      <line x1="16" y1="2" x2="16" y2="6"></line>
                      <line x1="8" y1="2" x2="8" y2="6"></line>
                      <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                  </span>
                </div>

                {isCalendarOpen && (
                  <div className={styles.calendarDropdown} onClick={(e) => e.stopPropagation()}>
                    <div className={styles.calendarHeader} style={{ justifyContent: 'center', gap: '8px' }}>
                      <div style={{ position: 'relative' }}>
                        <div
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: '1px solid #e2e8f0',
                            fontSize: '13px',
                            fontWeight: 600,
                            color: '#1a1515',
                            backgroundColor: '#ffffff',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          onClick={() => {
                            setIsMonthSelectOpen(!isMonthSelectOpen);
                            setIsYearSelectOpen(false);
                          }}
                        >
                          <span>{monthNames[currCalendarDate.getMonth()]}</span>
                          <span className={styles.selectArrow} style={{ transform: isMonthSelectOpen ? 'rotate(180deg)' : 'none' }}></span>
                        </div>

                        {isMonthSelectOpen && (
                          <div
                            className={styles.dropdownMenu}
                            style={{
                              position: 'absolute',
                              top: 'calc(100% + 4px)',
                              left: 0,
                              width: '140px',
                              zIndex: 120,
                              maxHeight: '160px',
                              overflowY: 'auto',
                              scrollbarWidth: 'none'
                            }}
                          >
                            {monthNames.map((mName, idx) => {
                              const isSelectedMonth = currCalendarDate.getMonth() === idx;
                              return (
                                <div
                                  key={mName}
                                  className={`${styles.dropdownItem} ${isSelectedMonth ? styles.dropdownItemActive : ''}`}
                                  onClick={() => {
                                    setCurrCalendarDate(new Date(currCalendarDate.getFullYear(), idx, 1));
                                    setIsMonthSelectOpen(false);
                                  }}
                                >
                                  <span>{mName}</span>
                                  {isSelectedMonth && <span className={styles.checkIcon}>✓</span>}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div style={{ position: 'relative' }}>
                        <div
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: '1px solid #e2e8f0',
                            fontSize: '13px',
                            fontWeight: 600,
                            color: '#1a1515',
                            backgroundColor: '#ffffff',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          onClick={() => {
                            setIsYearSelectOpen(!isYearSelectOpen);
                            setIsMonthSelectOpen(false);
                          }}
                        >
                          <span>{currCalendarDate.getFullYear()}</span>
                          <span className={styles.selectArrow} style={{ transform: isYearSelectOpen ? 'rotate(180deg)' : 'none' }}></span>
                        </div>

                        {isYearSelectOpen && (
                          <div
                            className={styles.dropdownMenu}
                            style={{
                              position: 'absolute',
                              top: 'calc(100% + 4px)',
                              right: 0,
                              width: '100px',
                              zIndex: 120,
                              maxHeight: '160px',
                              overflowY: 'auto',
                              scrollbarWidth: 'none'
                            }}
                          >
                            {yearsList.map(y => {
                              const isSelectedYear = currCalendarDate.getFullYear() === y;
                              return (
                                <div
                                  key={y}
                                  className={`${styles.dropdownItem} ${isSelectedYear ? styles.dropdownItemActive : ''}`}
                                  onClick={() => {
                                    setCurrCalendarDate(new Date(y, currCalendarDate.getMonth(), 1));
                                    setIsYearSelectOpen(false);
                                  }}
                                >
                                  <span>{y}</span>
                                  {isSelectedYear && <span className={styles.checkIcon}>✓</span>}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className={styles.calendarGrid}>
                      <div className={styles.calendarDayHead}>Пн</div>
                      <div className={styles.calendarDayHead}>Вт</div>
                      <div className={styles.calendarDayHead}>Ср</div>
                      <div className={styles.calendarDayHead}>Чт</div>
                      <div className={styles.calendarDayHead}>Пт</div>
                      <div className={styles.calendarDayHead}>Сб</div>
                      <div className={styles.calendarDayHead}>Нд</div>
                      {renderCalendarDays()}
                    </div>
                  </div>
                )}

                {errors.date && <span className={styles.errorText}>{errors.date}</span>}
              </div>

              {/* 3. Мережа АЗС / Зарядна станція */}
              <div className={styles.fieldGroup}>
                <label className={styles.label}>
                  {isElectric ? 'Зарядна станція / мережа' : 'Мережа АЗС'} <span className={styles.required}>*</span>
                </label>


                <div className={styles.inputWrapper}>
                  <input
                    type="text"
                    placeholder={isElectric ? "Наприклад, ТОКА, AutoEnterprise..." : "Наприклад, ОККО, WOG..."}
                    className={`${styles.input} ${styles.stationInput} ${errors.station ? styles.inputError : ''}`}
                    value={station}
                    onFocus={() => setIsStationDropdownOpen(true)}
                    onChange={(e) => {
                      const newStation = e.target.value;
                      setStation(newStation);

                      if (!newStation.trim()) {
                        setFuelType('');
                        setPrice('');
                      }

                      setIsStationDropdownOpen(true);
                      clearFieldError('station');
                    }}
                  />

                  <button
                    type="button"
                    className={styles.stationToggleBtn}
                    onClick={() => {
                      setIsStationDropdownOpen(prev => !prev);
                    }}
                    aria-label="Відкрити або закрити список станцій"
                    aria-expanded={isStationDropdownOpen}
                  >
                    <span
                      className={styles.selectArrow}
                      aria-hidden="true"
                      style={{
                        transform: isStationDropdownOpen
                          ? 'rotate(225deg)'
                          : 'rotate(45deg)',
                      }}
                    />
                  </button>
                </div>

                {isStationDropdownOpen && filteredStations.length > 0 && (
                  <div className={styles.dropdownMenu}>
                    {filteredStations.map((stItem) => (
                      <div
                        key={stItem}
                        className={`${styles.dropdownItem} ${station.toLowerCase() === stItem.toLowerCase() ? styles.dropdownItemActive : ''}`}
                        onClick={() => {
                          setStation(stItem);
                          setFuelType('');
                          setPrice('');
                          setIsStationDropdownOpen(false);
                          clearFieldError('station');
                        }}
                      >
                        <span>{stItem}</span>
                        {station.toLowerCase() === stItem.toLowerCase() && <span className={styles.checkIcon}>✓</span>}
                      </div>
                    ))}
                  </div>
                )}

                {errors.station && <span className={styles.errorText}>{errors.station}</span>}
              </div>

              {/* 4. Тип пального / Тип зарядки */}
              <div className={styles.fieldGroup}>
                <label className={styles.label}>
                  {isElectric ? 'Тип зарядки' : 'Тип пального'} <span className={styles.required}>*</span>
                </label>
                <div
                  className={`${styles.customSelectBtn} ${errors.fuelType ? styles.inputError : ''}`}
                  onClick={() => {
                    if (station.trim()) {
                      setIsFuelDropdownOpen(!isFuelDropdownOpen);
                    }
                  }}
                  style={{
                    opacity: station.trim() ? 1 : 0.6,
                    cursor: station.trim() ? 'pointer' : 'not-allowed'
                  }}
                >
                  <span style={{ color: fuelType ? '#1a1515' : '#8c8585' }}>
                    {fuelType || (isElectric ? 'Спершу оберіть станцію' : 'Спершу оберіть АЗС')}
                  </span>
                  <span
                    className={styles.selectArrow}
                    style={{
                      transform: isFuelDropdownOpen
                        ? 'rotate(225deg)'
                        : 'rotate(45deg)',
                    }}
                  />
                </div>

                {isFuelDropdownOpen && station.trim() && (
                  <div className={styles.dropdownMenu}>
                    {getAvailableFuelTypes().map((typeItem) => (
                      <div
                        key={typeItem}
                        className={`${styles.dropdownItem} ${fuelType === typeItem ? styles.dropdownItemActive : ''}`}
                        onClick={() => {
                          setFuelType(typeItem);
                          clearFieldError('fuelType');
                          setIsFuelDropdownOpen(false);
                        }}
                      >
                        <span>{typeItem}</span>
                        {fuelType === typeItem && <span className={styles.checkIcon}>✓</span>}
                      </div>
                    ))}
                  </div>
                )}
                {errors.fuelType && <span className={styles.errorText}>{errors.fuelType}</span>}
              </div>

              {/* 5. Об'єм пального / Об'єм енергії */}
              <div className={styles.fieldGroup}>
                <label className={styles.label}>
                  {isElectric ? "Об'єм енергії, кВт·год" : "Об'єм пального, л"} <span className={styles.required}>*</span>
                </label>
                <div className={styles.numberInputWrapper}>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder={isElectric ? "Наприклад, 45" : "Наприклад, 40"}
                    className={`${styles.input} ${styles.numberInput} ${errors.volume ? styles.inputError : ''}`}
                    value={volume}
                    onChange={(e) => {
                      setVolume(e.target.value);
                      clearFieldError('volume');
                    }}
                  />
                  <div className={styles.spinnerControls}>
                    <span className={styles.spinnerUp} onClick={() => handleStepValue(volume, setVolume, 1, 'volume')}>▲</span>
                    <span className={styles.spinnerDown} onClick={() => handleStepValue(volume, setVolume, -1, 'volume')}>▼</span>
                  </div>
                </div>
                {errors.volume && <span className={styles.errorText}>{errors.volume}</span>}
              </div>

              {/* 6. Ціна за літр / кВт·год */}
              <div className={styles.fieldGroup}>
                <label className={styles.label}>
                  {isElectric ? 'Ціна за кВт·год, грн' : 'Ціна за літр, грн'} <span className={styles.required}>*</span>
                </label>
                <div className={styles.numberInputWrapper}>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder={isElectric ? "Наприклад, 14.50" : "Наприклад, 92.90"}
                    className={`${styles.input} ${styles.numberInput} ${errors.price ? styles.inputError : ''}`}
                    value={price}
                    onChange={(e) => {
                      setPrice(e.target.value);
                      clearFieldError('price');
                    }}
                  />
                  <div className={styles.spinnerControls}>
                    <span className={styles.spinnerUp} onClick={() => handleStepValue(price, setPrice, 1, 'price')}>▲</span>
                    <span className={styles.spinnerDown} onClick={() => handleStepValue(price, setPrice, -1, 'price')}>▼</span>
                  </div>
                </div>
                {errors.price && <span className={styles.errorText}>{errors.price}</span>}
              </div>

              {/* 7. Чекбокс Повний бак */}
              <div className={styles.fullWidthField}>
                <label
                  className={styles.checkboxLabel}
                  onClick={() => setIsFullTank(!isFullTank)}
                >
                  <div className={`${styles.customCheckbox} ${isFullTank ? styles.checkboxChecked : ''}`}>
                    {isFullTank && <span className={styles.checkmark}>✓</span>}
                  </div>
                  <span>{isElectric ? 'Зарядка до 100% (повна батарея)' : 'Заправка до повного бака'}</span>
                </label>
              </div>


              {/* 8. Загальна сума */}
              <div className={styles.fieldGroup}>
                <label className={styles.label}>
                  Загальна сума, грн <span className={styles.required}>*</span>
                </label>

                <div className={styles.numberInputWrapper}>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="Розраховується автоматично"
                    className={`${styles.input} ${styles.numberInput} ${errors.totalSum ? styles.inputError : ''}`}
                    value={totalSum}
                    readOnly
                    title="Сума автоматично розраховується за кількістю літрів та ціною за літр"
                  />

                </div>

                {errors.totalSum && (
                  <span className={styles.errorText}>{errors.totalSum}</span>
                )}
              </div>

              {/* 9. Поточний пробіг */}
              <div className={styles.fieldGroup}>
                <label className={styles.label}>
                  Поточний пробіг, км <span className={styles.required}>*</span>
                </label>
                <div className={styles.numberInputWrapper}>
                  <input
                    type="number"
                    min="1"
                    placeholder="Наприклад, 185200"
                    className={`${styles.input} ${styles.numberInput} ${errors.mileage ? styles.inputError : ''}`}
                    value={mileage}
                    onChange={(e) => {
                      setMileage(e.target.value);
                      clearFieldError('mileage');
                    }}
                  />
                  <div className={styles.spinnerControls}>
                    <span className={styles.spinnerUp} onClick={() => handleStepValue(mileage, setMileage, 100, 'mileage')}>▲</span>
                    <span className={styles.spinnerDown} onClick={() => handleStepValue(mileage, setMileage, -100, 'mileage')}>▼</span>
                  </div>
                </div>
                {errors.mileage && <span className={styles.errorText}>{errors.mileage}</span>}
              </div>
            </div>

            {errors.submit && (
              <div
                role="alert"
                style={{
                  padding: '10px 14px',
                  marginBottom: '14px',
                  borderRadius: '8px',
                  backgroundColor: '#fff1f2',
                  color: '#9b1c31',
                  fontSize: '13px',
                  textAlign: 'center',
                }}
              >
                {errors.submit}
              </div>
            )}
          </fieldset>

          {/* 10. Кнопки */}
          <div className={styles.footer}>
            <button type="button" className={styles.cancelButton} onClick={handleClose}>
              Скасувати
            </button>
            <button
              type="submit"
              className={styles.submitButton}
              disabled={isSaving}
            >
              {isSaving
                ? 'Збереження...'
                : isElectric
                  ? 'Зберегти зарядку'
                  : 'Зберегти заправку'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};