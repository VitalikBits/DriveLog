import React, { useState, useEffect, useRef } from 'react';
import { X, Car, Upload } from 'lucide-react';
import styles from './AddEditVehicleModal.module.css';

interface AddEditVehicleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (carData: any) => void;
  initialData?: any;
  isEditMode?: boolean;
}

export const AddEditVehicleModal: React.FC<AddEditVehicleModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  isEditMode = false,
}) => {
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [fuelType, setFuelType] = useState('');
  const [engineVolume, setEngineVolume] = useState('');
  const [mileage, setMileage] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isFuelDropdownOpen, setIsFuelDropdownOpen] = useState(false);
  
  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  // Перевірка чи вибрано електромобіль
  const isElectric = fuelType === 'Електро';

  // Синхронізуємо стан форми при відкритті або зміні initialData
  useEffect(() => {
    if (isOpen) {
      if (isEditMode && initialData) {
        const cleanEngineVolume = initialData.engineVolume?.toString().replace(/[^0-9.,]/g, '') || '';
        const cleanMileage = initialData.mileage?.toString().replace(/[^0-9]/g, '') || '';

        setBrand(initialData.brand || '');
        setModel(initialData.model || '');
        setYear(initialData.year || '');
        setFuelType(initialData.fuelType || '');
        setEngineVolume(cleanEngineVolume);
        setMileage(cleanMileage);
        setImageUrl(initialData.imageUrl || '');
      } else {
        setBrand('');
        setModel('');
        setYear('');
        setFuelType('');
        setEngineVolume('');
        setMileage('');
        setImageUrl('');
      }
      setErrors({});
      setIsFuelDropdownOpen(false);
    }
  }, [isOpen, isEditMode, initialData]);

  if (!isOpen) return null;

  // Обробка вибору файлу з галереї
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const localUrl = URL.createObjectURL(file);
      setImageUrl(localUrl);
    }
  };

  const validate = () => {
    const newErrors: { [key: string]: string } = {};
    
    if (!brand.trim()) newErrors.brand = "Введіть марку";
    if (!model.trim()) newErrors.model = "Введіть модель";
    
    if (!year) {
      newErrors.year = "Введіть рік випуску";
    } else if (isNaN(Number(year)) || Number(year) < 1900 || Number(year) > 2026) {
      newErrors.year = "Введіть коректний рік";
    }

    if (!fuelType) newErrors.fuelType = "Оберіть тип пального";

    // Валідація об'єму двигуна / ємності батареї
    const parsedVolume = Number(engineVolume.replace(',', '.'));
    if (!engineVolume) {
      newErrors.engineVolume = isElectric ? "Введіть ємність батареї" : "Введіть об'єм двигуна";
    } else if (isNaN(parsedVolume)) {
      newErrors.engineVolume = "Має бути числом";
    } else if (parsedVolume < 0) {
      newErrors.engineVolume = isElectric ? "Ємність не може бути від'ємною" : "Об'єм не може бути від'ємним";
    } else if (parsedVolume === 0) {
      newErrors.engineVolume = isElectric ? "Ємність має бути більшою за 0" : "Об'єм має бути більшим за 0";
    }

    // Валідація пробігу
    const parsedMileage = Number(mileage);
    if (!mileage) {
      newErrors.mileage = "Введіть пробіг";
    } else if (isNaN(parsedMileage)) {
      newErrors.mileage = "Має бути числом";
    } else if (parsedMileage < 0) {
      newErrors.mileage = "Пробіг не може бути від'ємним";
    } else if (isEditMode && initialData && initialData.mileage !== undefined) {
      const initialMileageNum = Number(initialData.mileage);
      if (parsedMileage < initialMileageNum) {
        newErrors.mileage = `Пробіг < поточного (${initialMileageNum} км)`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onSave({ brand, model, year, fuelType, engineVolume, mileage, imageUrl });
    onClose();
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2 className={styles.title}>
            {isEditMode ? 'Редагувати автомобіль' : 'Додати новий автомобіль'}
          </h2>
          <button className={styles.closeBtn} onClick={onClose} type="button">
            <X size={20} />
          </button>
        </div>

        <div className={styles.divider} />

        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Прихований інпут для завантаження файлу з галереї */}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            style={{ display: 'none' }} 
          />

          {/* Клікабельна зона завантаження / прев'ю фото */}
          <div 
            className={styles.imageUploadBox} 
            onClick={() => fileInputRef.current?.click()}
          >
            {imageUrl ? (
              <div className={styles.imagePreviewContainer}>
                <img src={imageUrl} alt="Car preview" className={styles.imagePreview} />
                <div className={styles.imageOverlayText}>
                  <Upload size={16} /> Змінити фото
                </div>
              </div>
            ) : (
              <>
                <div className={styles.carIconCircle}>
                  <Car size={22} />
                </div>
                <span className={styles.uploadTitle}>Завантажити фото авто</span>
                <span className={styles.uploadSubtitle}>або фото підтягнеться автоматично після вибору марки та моделі</span>
              </>
            )}
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label>Марка <span>*</span></label>
              <input 
                type="text" 
                placeholder="Наприклад, Volkswagen" 
                value={brand} 
                onChange={(e) => {
                  setBrand(e.target.value);
                  clearError('brand');
                }}
                className={errors.brand ? styles.inputError : ''}
              />
              {errors.brand && <span className={styles.errorText}>{errors.brand}</span>}
            </div>
            <div className={styles.field}>
              <label>Модель <span>*</span></label>
              <input 
                type="text" 
                placeholder="Наприклад, Passat B8" 
                value={model} 
                onChange={(e) => {
                  setModel(e.target.value);
                  clearError('model');
                }}
                className={errors.model ? styles.inputError : ''}
              />
              {errors.model && <span className={styles.errorText}>{errors.model}</span>}
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label>Рік випуску <span>*</span></label>
              <input 
                type="text" 
                placeholder="Наприклад, 2017" 
                value={year} 
                onChange={(e) => {
                  setYear(e.target.value);
                  clearError('year');
                }}
                className={errors.year ? styles.inputError : ''}
              />
              {errors.year && <span className={styles.errorText}>{errors.year}</span>}
            </div>

            {/* Тип пального у стилі випадаючого меню АЗС */}
            <div className={styles.field}>
              <label>
                Тип пального <span>*</span>
              </label>
              <div
                className={`${styles.customSelectBtn} ${errors.fuelType ? styles.inputError : ''}`}
                onClick={() => setIsFuelDropdownOpen(!isFuelDropdownOpen)}
              >
                <span style={{ color: fuelType ? '#111827' : '#9ca3af' }}>
                  {fuelType || 'Оберіть тип'}
                </span>
                <span className={styles.selectArrow}></span>
              </div>

              {isFuelDropdownOpen && (
                <div className={styles.dropdownMenu}>
                  {['Бензин', 'Дизель', 'Газ / Бензин', 'Електро', 'Гібрид'].map((type) => (
                    <div
                      key={type}
                      className={`${styles.dropdownItem} ${fuelType === type ? styles.dropdownItemActive : ''}`}
                      onClick={() => {
                        setFuelType(type);
                        clearError('fuelType');
                        setIsFuelDropdownOpen(false);
                      }}
                    >
                      <span>{type}</span>
                      {fuelType === type && <span className={styles.checkIcon}>✓</span>}
                    </div>
                  ))}
                </div>
              )}
              {errors.fuelType && <span className={styles.errorText}>{errors.fuelType}</span>}
            </div>
          </div>

          <div className={styles.row}>
            {/* Динамічна зміна лейбла та плейсхолдера для об'єму двигуна / ємності батареї */}
            <div className={styles.field}>
              <label>
                {isElectric ? "Ємність батареї, кВт·год" : "Об'єм двигуна, л"} <span>*</span>
              </label>
              <input 
                type="text" 
                placeholder={isElectric ? "Наприклад, 75" : "Наприклад, 2.0"} 
                value={engineVolume} 
                onChange={(e) => {
                  setEngineVolume(e.target.value);
                  clearError('engineVolume');
                }}
                className={errors.engineVolume ? styles.inputError : ''}
              />
              {errors.engineVolume && <span className={styles.errorText}>{errors.engineVolume}</span>}
            </div>

            <div className={styles.field}>
              <label>Початковий пробіг, км <span>*</span></label>
              <input 
                type="text" 
                placeholder="Наприклад, 180000" 
                value={mileage} 
                onChange={(e) => {
                  setMileage(e.target.value);
                  clearError('mileage');
                }}
                className={errors.mileage ? styles.inputError : ''}
              />
              {errors.mileage && <span className={styles.errorText}>{errors.mileage}</span>}
            </div>
          </div>

          <div className={styles.footer}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Скасувати
            </button>
            <button type="submit" className={styles.saveBtn}>
              {isEditMode ? 'Зберегти зміни' : 'Зберегти авто'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};