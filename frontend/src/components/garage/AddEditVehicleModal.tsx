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
    if (!engineVolume) {
      newErrors.engineVolume = "Введіть об'єм двигуна";
    } else if (isNaN(Number(engineVolume.replace(',', '.')))) {
      newErrors.engineVolume = "Має бути числом";
    }
    if (!mileage) {
      newErrors.mileage = "Введіть пробіг";
    } else if (isNaN(Number(mileage))) {
      newErrors.mileage = "Має бути числом";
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
                  if (errors.brand) setErrors({ ...errors, brand: '' });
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
                  if (errors.model) setErrors({ ...errors, model: '' });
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
                  if (errors.year) setErrors({ ...errors, year: '' });
                }}
                className={errors.year ? styles.inputError : ''}
              />
              {errors.year && <span className={styles.errorText}>{errors.year}</span>}
            </div>
            <div className={styles.field}>
              <label>Тип пального <span>*</span></label>
              <select 
                value={fuelType} 
                onChange={(e) => {
                  setFuelType(e.target.value);
                  if (errors.fuelType) setErrors({ ...errors, fuelType: '' });
                }}
                className={errors.fuelType ? styles.inputError : ''}
              >
                <option value="">Оберіть тип</option>
                <option value="Дизель">Дизель</option>
                <option value="Бензин">Бензин</option>
                <option value="Електро">Електро</option>
                <option value="Гібрид">Гібрид</option>
              </select>
              {errors.fuelType && <span className={styles.errorText}>{errors.fuelType}</span>}
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label>Об'єм двигуна, л <span>*</span></label>
              <input 
                type="text" 
                placeholder="Наприклад, 2.0" 
                value={engineVolume} 
                onChange={(e) => {
                  setEngineVolume(e.target.value);
                  if (errors.engineVolume) setErrors({ ...errors, engineVolume: '' });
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
                  if (errors.mileage) setErrors({ ...errors, mileage: '' });
                }}
                className={errors.mileage ? styles.inputError : ''}
              />
              {errors.mileage && <span className={styles.errorText}>{errors.mileage}</span>}
            </div>
          </div>

          <div className={styles.divider} style={{ margin: '4px 0' }} />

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