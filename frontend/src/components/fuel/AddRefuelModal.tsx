import React, { useState, useEffect } from 'react';
import styles from './AddRefuelModal.module.css';

export interface RefuelData {
  date: string;
  station: string;
  fuelType: string;
  volume: string;
  price: string;
  totalSum: string;
  mileage: string;
  isFullTank: boolean;
}

interface AddRefuelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddRefuel: (data: RefuelData) => void;
  maxCurrentMileage?: number;
}

// Популярні мережі АЗС для випадаючого списку-підказки
const popularStations = [
  'ОККО',
  'WOG',
  'UKRNAFTA',
  'UPG',
  'SOCAR',
  'Shell',
  'AMIC',
  'KLO',
];

const stationFuelMap: { [key: string]: string[] } = {
  'ОККО': ['A-95 Pulls', 'A-95 Євро', 'Pulls Diesel', 'ДП Євро', 'Газ'],
  'WOG': ['A-95 Mustang', 'A-95', 'Mustang Diesel', 'ДП', 'Газ'],
  'UKRNAFTA': ['A-95 Energy', 'A-95', 'ДП Energy', 'A-92', 'Газ'],
  'UPG': ['UPG100', 'A-95', 'euroDiesel', 'A-92', 'Газ'],
  'SOCAR': ['A-95 Nano', 'A-95', 'Nano ДП', 'Газ'],
  'Shell': ['V-Power 95', 'A-95', 'V-Power Diesel', 'ДП', 'Газ'],
  'AMIC': ['A-95 Premium', 'A-95', 'ДП Premium', 'Газ'],
  'KLO': ['VENTUS 95', 'A-95', 'VENTUS Diesel', 'Газ'],
  'Загальний список': ['A-95 Pulls', 'A-95 Mustang', 'A-95', 'A-92', 'ДП Nano', 'ДП', 'Газ']
};

export const AddRefuelModal: React.FC<AddRefuelModalProps> = ({
  isOpen,
  onClose,
  onAddRefuel,
  maxCurrentMileage = 0,
}) => {
  const getTodayFormatted = () => {
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const yyyy = today.getFullYear();
    return `${dd}.${mm}.${yyyy}`;
  };

  const [car, setCar] = useState('Volkswagen Passat B8');
  const [dateStr, setDateStr] = useState(getTodayFormatted());
  const [station, setStation] = useState('');
  const [fuelType, setFuelType] = useState('A-95');
  const [volume, setVolume] = useState('');
  const [price, setPrice] = useState('');
  const [isFullTank, setIsFullTank] = useState(false);
  const [totalSum, setTotalSum] = useState('');
  const [mileage, setMileage] = useState('');

  // Дропдауни
  const [isCarDropdownOpen, setIsCarDropdownOpen] = useState(false);
  const [isFuelDropdownOpen, setIsFuelDropdownOpen] = useState(false);
  const [isStationDropdownOpen, setIsStationDropdownOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  // Стейт поточної дати для календаря
  const [currCalendarDate, setCurrCalendarDate] = useState(new Date());

  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const resetForm = () => {
    setCar('Volkswagen Passat B8');
    setDateStr(getTodayFormatted());
    setStation('');
    setFuelType('A-95');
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
    setCurrCalendarDate(new Date());
  };

  useEffect(() => {
    if (isOpen) {
      resetForm();
    }
  }, [isOpen]);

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
    const matchedKey = Object.keys(stationFuelMap).find(
      key => key.toLowerCase() === station.trim().toLowerCase()
    );
    return matchedKey ? stationFuelMap[matchedKey] : stationFuelMap['Загальний список'];
  };

  // Фільтрація підказок АЗС при вводі тексту
  const filteredStations = popularStations.filter(s =>
    s.toLowerCase().includes(station.trim().toLowerCase())
  );

  const validate = () => {
    const newErrors: { [key: string]: string } = {};

    if (!dateStr.trim()) {
      newErrors.date = "Оберіть дату";
    } else {
      const parts = dateStr.split('.');
      if (parts.length !== 3) {
        newErrors.date = "Формат: ДД.ММ.РРРР";
      } else {
        const dd = parseInt(parts[0], 10);
        const mm = parseInt(parts[1], 10) - 1;
        const yyyy = parseInt(parts[2], 10);
        const parsedDate = new Date(yyyy, mm, dd);
        const today = new Date();

        if (isNaN(parsedDate.getTime()) || parsedDate.getDate() !== dd || parsedDate.getMonth() !== mm) {
          newErrors.date = "Неіснуюча дата";
        } else if (parsedDate > today) {
          newErrors.date = "Дата не може бути у майбутньому";
        }
      }
    }

    if (!station.trim()) newErrors.station = "Вкажіть АЗС";

    const volNum = parseFloat(volume);
    if (!volume || isNaN(volNum) || volNum <= 0) newErrors.volume = "Має бути більше 0";

    const priceNum = parseFloat(price);
    if (!price || isNaN(priceNum) || priceNum <= 0) newErrors.price = "Має бути більше 0";

    const sumNum = parseFloat(totalSum);
    if (!totalSum || isNaN(sumNum) || sumNum <= 0) newErrors.totalSum = "Має бути більше 0";

    const mileageNum = parseFloat(mileage);
    if (!mileage || isNaN(mileageNum) || mileageNum <= 0) {
      newErrors.mileage = "Має бути більше 0";
    } else if (maxCurrentMileage > 0 && mileageNum < maxCurrentMileage) {
      newErrors.mileage = `Не може бути меншим ніж ${maxCurrentMileage.toLocaleString('uk-UA')} км`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onAddRefuel({
      date: dateStr,
      station: station.trim(),
      fuelType,
      volume,
      price,
      totalSum,
      mileage,
      isFullTank,
    });

    handleClose();
  };

  const monthNames = [
    'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
    'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
  ];

  const yearsList = Array.from({ length: new Date().getFullYear() - 2015 + 1 }, (_, i) => 2015 + i);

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
      const isFuture = cellDate > today;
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
              clearFieldError('date');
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
        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>Додати заправку</h2>
          <button className={styles.closeButton} onClick={handleClose}>✕</button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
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
                <span className={styles.selectArrow}></span>
              </div>

              {isCarDropdownOpen && (
                <div className={styles.dropdownMenu}>
                  {['Volkswagen Passat B8', 'Audi A6 C8', 'BMW 5 Series'].map((carItem) => (
                    <div
                      key={carItem}
                      className={`${styles.dropdownItem} ${car === carItem ? styles.dropdownItemActive : ''}`}
                      onClick={() => {
                        setCar(carItem);
                        setIsCarDropdownOpen(false);
                      }}
                    >
                      <span>{carItem}</span>
                      {car === carItem && <span className={styles.checkIcon}>✓</span>}
                    </div>
                  ))}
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
                    clearFieldError('date');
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
                  <div className={styles.calendarHeader}>
                    <button 
                      type="button"
                      className={styles.calendarNavBtn} 
                      onClick={() => setCurrCalendarDate(new Date(currCalendarDate.getFullYear(), currCalendarDate.getMonth() - 1, 1))}
                    >
                      ◄
                    </button>

                    <div className={styles.calendarSelectsGroup}>
                      <select
                        className={styles.calendarHeaderSelect}
                        value={currCalendarDate.getMonth()}
                        onChange={(e) => setCurrCalendarDate(new Date(currCalendarDate.getFullYear(), parseInt(e.target.value, 10), 1))}
                      >
                        {monthNames.map((name, idx) => (
                          <option key={idx} value={idx}>{name}</option>
                        ))}
                      </select>

                      <select
                        className={styles.calendarHeaderSelect}
                        value={currCalendarDate.getFullYear()}
                        onChange={(e) => setCurrCalendarDate(new Date(parseInt(e.target.value, 10), currCalendarDate.getMonth(), 1))}
                      >
                        {yearsList.map(y => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>

                    <button 
                      type="button"
                      className={styles.calendarNavBtn}
                      onClick={() => setCurrCalendarDate(new Date(currCalendarDate.getFullYear(), currCalendarDate.getMonth() + 1, 1))}
                    >
                      ►
                    </button>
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

            {/* 3. Мережа АЗС (Combobox з варіантами) */}
            <div className={styles.fieldGroup}>
              <label className={styles.label}>
                Мережа АЗС <span className={styles.required}>*</span>
              </label>
              <div className={styles.inputWrapper}>
                <input
                  type="text"
                  placeholder="Наприклад, ОККО, UPG..."
                  className={`${styles.input} ${errors.station ? styles.inputError : ''}`}
                  value={station}
                  onFocus={() => setIsStationDropdownOpen(true)}
                  onChange={(e) => {
                    setStation(e.target.value);
                    setIsStationDropdownOpen(true);
                    clearFieldError('station');
                  }}
                />
              </div>

              {isStationDropdownOpen && filteredStations.length > 0 && (
                <div className={styles.dropdownMenu}>
                  {filteredStations.map((stItem) => (
                    <div
                      key={stItem}
                      className={`${styles.dropdownItem} ${station.toLowerCase() === stItem.toLowerCase() ? styles.dropdownItemActive : ''}`}
                      onClick={() => {
                        setStation(stItem);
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

            {/* 4. Тип пального */}
            <div className={styles.fieldGroup}>
              <label className={styles.label}>
                Тип пального <span className={styles.required}>*</span>
              </label>
              <div 
                className={styles.customSelectBtn}
                onClick={() => setIsFuelDropdownOpen(!isFuelDropdownOpen)}
              >
                <span>{fuelType}</span>
                <span className={styles.selectArrow}></span>
              </div>

              {isFuelDropdownOpen && (
                <div className={styles.dropdownMenu}>
                  {getAvailableFuelTypes().map((typeItem) => (
                    <div
                      key={typeItem}
                      className={`${styles.dropdownItem} ${fuelType === typeItem ? styles.dropdownItemActive : ''}`}
                      onClick={() => {
                        setFuelType(typeItem);
                        setIsFuelDropdownOpen(false);
                      }}
                    >
                      <span>{typeItem}</span>
                      {fuelType === typeItem && <span className={styles.checkIcon}>✓</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 5. Об'єм пального */}
            <div className={styles.fieldGroup}>
              <label className={styles.label}>
                Об'єм пального, л <span className={styles.required}>*</span>
              </label>
              <div className={styles.numberInputWrapper}>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="Наприклад, 40"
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

            {/* 6. Ціна за літр */}
            <div className={styles.fieldGroup}>
              <label className={styles.label}>
                Ціна за літр, грн <span className={styles.required}>*</span>
              </label>
              <div className={styles.numberInputWrapper}>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="Наприклад, 95.90"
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

            {/* 7. Чекбокс Заправка до повного бака */}
            <div className={styles.fullWidthField}>
              <label 
                className={styles.checkboxLabel}
                onClick={() => setIsFullTank(!isFullTank)}
              >
                <div className={`${styles.customCheckbox} ${isFullTank ? styles.checkboxChecked : ''}`}>
                  {isFullTank && <span className={styles.checkmark}>✓</span>}
                </div>
                <span>Заправка до повного бака</span>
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
                  placeholder="Наприклад, 3836"
                  className={`${styles.input} ${styles.numberInput} ${errors.totalSum ? styles.inputError : ''}`}
                  value={totalSum}
                  onChange={(e) => {
                    setTotalSum(e.target.value);
                    clearFieldError('totalSum');
                  }}
                />
                <div className={styles.spinnerControls}>
                  <span className={styles.spinnerUp} onClick={() => handleStepValue(totalSum, setTotalSum, 10, 'totalSum')}>▲</span>
                  <span className={styles.spinnerDown} onClick={() => handleStepValue(totalSum, setTotalSum, -10, 'totalSum')}>▼</span>
                </div>
              </div>
              {errors.totalSum && <span className={styles.errorText}>{errors.totalSum}</span>}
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

          <div className={styles.divider}></div>

          {/* 10. Кнопки по центру */}
          <div className={styles.footer}>
            <button type="button" className={styles.cancelButton} onClick={handleClose}>
              Скасувати
            </button>
            <button type="submit" className={styles.submitButton}>
              Зберегти заправку
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};