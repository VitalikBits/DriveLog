import React, { useState, useEffect, useRef } from 'react';
import { X, Car, Upload, AlertCircle } from 'lucide-react';
import styles from './AddEditVehicleModal.module.css';
import { getCarCatalogImage, type CarImage } from '../../services/carImageService';

interface AddEditVehicleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (carData: any) => Promise<void>;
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
  const [hasCustomImage, setHasCustomImage] = useState(false);
  const [carImageInfo, setCarImageInfo] = useState<CarImage | null>(null);

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isFuelDropdownOpen, setIsFuelDropdownOpen] = useState(false);
  // Блокуємо прокручування сторінки, поки відкрита форма
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  // Перевірка чи вибрано електромобіль
  const isElectric = fuelType === 'Електро';

  // Синхронізуємо стан форми при відкритті або зміні initialData

  useEffect(() => {
    if (!isOpen) return;

    if (isEditMode && initialData) {
      const fuelLabels: Record<string, string> = {
        PETROL: 'Бензин',
        DIESEL: 'Дизель',
        LPG: 'Газ / Бензин',
        ELECTRIC: 'Електро',
        HYBRID: 'Гібрид',
      };

      setBrand(initialData.brand ?? '');
      setModel(initialData.model ?? '');
      setYear(String(initialData.year ?? ''));
      setFuelType(fuelLabels[initialData.fuel_type] ?? '');
      setEngineVolume(String(initialData.engine_volume ?? ''));
      setMileage(String(initialData.current_mileage ?? ''));

      const savedPhotoUrl = initialData.photo_url ?? '';

      // Старі автоматичні фото з CarAPI потрібно замінити
      const isOldCarApiPhoto = savedPhotoUrl.startsWith(
        'https://cdn.trustcar.info/carphotos/'
      );

      setImageUrl(isOldCarApiPhoto ? '' : savedPhotoUrl);

      // Захищаємо наявні фото, крім старих CarAPI
      setHasCustomImage(Boolean(savedPhotoUrl) && !isOldCarApiPhoto);

    } else {
      setBrand('');
      setModel('');
      setYear('');
      setFuelType('');
      setEngineVolume('');
      setMileage('');
      setImageUrl('');
      setHasCustomImage(false);
    }

    setErrors({});
    setSaveError('');
    setIsFuelDropdownOpen(false);
  }, [isOpen, isEditMode, initialData]);

  // Автоматично підставляємо фото з каталогу,
  // якщо користувач не вибрав власну фотографію


  useEffect(() => {
    if (!isOpen || hasCustomImage) return;

    let cancelled = false;

    const loadCarImage = async () => {
      setImageUrl('');
      setCarImageInfo(null);

      if (!brand.trim() || !model.trim()) return;

      const carImage = await getCarCatalogImage(
        brand,
        model,
        year ? Number(year) : undefined
      );

      if (!cancelled) {
        setImageUrl(carImage?.imageUrl ?? '');
        setCarImageInfo(carImage);
      }
    };

    const timeout = window.setTimeout(loadCarImage, 500);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [brand, model, year, isOpen, hasCustomImage]);



  if (!isOpen) return null;


  // Обробка вибору та завантаження фотографії в Cloudinary
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file || isSaving) return;

    // Дозволяємо тільки JPG, PNG та WebP
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(file.type)) {
      setSaveError('Дозволені формати фото: JPG, PNG, WebP.');
      e.target.value = '';
      return;
    }

    // Максимальний розмір фотографії — 5 MB
    if (file.size > 5 * 1024 * 1024) {
      setSaveError('Розмір фотографії не повинен перевищувати 5 MB.');
      e.target.value = '';
      return;
    }

    setIsSaving(true);
    setSaveError('');

    try {
      const formData = new FormData();

      formData.append('file', file);
      formData.append('upload_preset', 'drivelog_vehicles');

      const response = await fetch(
        'https://api.cloudinary.com/v1_1/fhhwadav/image/upload',
        {
          method: 'POST',
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error('Помилка завантаження фотографії');
      }

      const data = await response.json();

      if (typeof data.secure_url !== 'string' || !data.secure_url.startsWith('https://res.cloudinary.com/')) {
        throw new Error('Cloudinary не повернув коректне посилання');
      }

      // Зберігаємо власну фотографію користувача
      setHasCustomImage(true);
      setImageUrl(data.secure_url);
      setCarImageInfo(null);
    } catch (error) {
      console.error('Помилка Cloudinary:', error);
      setSaveError('Не вдалося завантажити фотографію. Спробуйте ще раз.');
    } finally {
      setIsSaving(false);
      e.target.value = '';
    }
  };


  // Єдина перевірка пробігу при введенні та збереженні
  const getMileageError = (value: string): string => {
    const text = value.trim();
    const parsedMileage = Number(text.replace(',', '.'));
    if (!text) return 'Введіть пробіг';
    if (!Number.isFinite(parsedMileage)) return 'Має бути числом';
    if (parsedMileage < 0) return "Пробіг не може бути від'ємним";
    if (!/^\d+$/.test(text) || !Number.isInteger(parsedMileage))
      return 'Пробіг має бути цілим числом';
    if (parsedMileage > 2_000_000)
      return 'Максимальний пробіг — 2 000 000 км';
    if (isEditMode && initialData?.current_mileage !== undefined) {
      const currentMileage = Number(initialData.current_mileage);
      if (parsedMileage < currentMileage)
        return `Пробіг не може бути меншим за поточний (${currentMileage.toLocaleString('uk-UA')} км)`;
    }
    return '';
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


    const mileageError = getMileageError(mileage);
    if (mileageError) newErrors.mileage = mileageError;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };




  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate() || isSaving) return;

    setIsSaving(true);
    setSaveError('');

    try {
      await onSave({
        brand,
        model,
        year,
        fuelType,
        engineVolume,
        mileage,
        imageUrl,
      });

      onClose();
    } catch (error) {
      console.error('Не вдалося зберегти автомобіль:', error);
      setSaveError('Перевірте введені дані. Якщо проблема повторюється, перевірте відповідь сервера.');
    } finally {
      setIsSaving(false);
    }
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
            accept="image/jpeg,image/png,image/webp"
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


          {carImageInfo && imageUrl === carImageInfo.imageUrl && (
            <div style={{
              fontSize: '12px',
              color: '#6b7280',
              marginTop: '-8px',
              marginBottom: '12px',
              lineHeight: '1.5',
            }}>
              Фото: {carImageInfo.author || 'Автор невідомий'} ·{' '}
              {carImageInfo.license}
              {carImageInfo.license === 'CC BY-SA 4.0' && (
                <>
                  {' · '}
                  <a
                    href="https://creativecommons.org/licenses/by-sa/4.0/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Ліцензія
                  </a>
                </>
              )}
            </div>
          )}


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
              <label>{isEditMode ? 'Поточний пробіг, км' : 'Початковий пробіг, км'} <span>*</span></label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="Наприклад, 180000"
                value={mileage}
                onChange={(e) => {
                  setMileage(e.target.value);
                  setErrors(prev => ({ ...prev, mileage: getMileageError(e.target.value) }));
                }}
                className={errors.mileage ? styles.inputError : ''}
              />
              {errors.mileage && <span className={styles.errorText}>{errors.mileage}</span>}
            </div>
          </div>


          {saveError && (
            <div className={styles.saveErrorBox} role="alert">
              <AlertCircle size={20} className={styles.saveErrorIcon} />

              <div className={styles.saveErrorContent}>
                <span className={styles.saveErrorTitle}>
                  {isEditMode
                    ? 'Не вдалося зберегти зміни'
                    : 'Не вдалося додати автомобіль'}
                </span>

                <span className={styles.saveErrorDescription}>
                  {saveError}
                </span>
              </div>
            </div>
          )}

          <div className={styles.footer}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
            >
              Скасувати
            </button>

            <button
              type="submit"
              className={styles.saveBtn}
              disabled={isSaving}
            >
              {isSaving
                ? 'Збереження...'
                : isEditMode
                  ? 'Зберегти зміни'
                  : 'Зберегти авто'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};