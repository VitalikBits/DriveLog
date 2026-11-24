import React, { useState, useEffect } from 'react';
import { X, User, Mail, Car, Save, Camera, MonitorCog } from 'lucide-react';
import styles from './ProfileModal.module.css';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: {
    name: string;
    email: string;
    avatar_url?: string | null;
  };
  onSave: (updatedUser: {
    name: string;
    email: string;
    avatar_url?: string | null;
  }) => Promise<void>;
  carsCount?: number; // Динамічна кількість автомобілів у гаражі
  userCreatedAt?: string;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSave,
  userCreatedAt,
  carsCount = 0,
}) => {
  const [name, setName] = useState(currentUser.name);
  const [email, setEmail] = useState(currentUser.email);

  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  useEffect(() => {
    setName(currentUser.name);
    setEmail(currentUser.email);
    setNameError('');
    setEmailError('');
    setAvatarPreview(null);
    setAvatarFile(null);
  }, [currentUser, isOpen]);

  const getCarsLabel = (count: number): string => {
    const lastTwoDigits = count % 100;
    const lastDigit = count % 10;

    if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
      return 'автомобілів';
    }

    if (lastDigit === 1) {
      return 'автомобіль';
    }

    if (lastDigit >= 2 && lastDigit <= 4) {
      return 'автомобілі';
    }

    return 'автомобілів';
  };

  if (!isOpen) return null;

  const validate = () => {
    let isValid = true;
    setNameError('');
    setEmailError('');

    if (!name.trim()) {
      setNameError("Будь ласка, вкажіть ім'я");
      isValid = false;
    } else if (name.trim().length > 50) {
      setNameError("Ім'я не може перевищувати 50 символів");
      isValid = false;
    }

    if (!email.trim()) {
      setEmailError('Будь ласка, вкажіть електронну пошту');
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Введіть коректну електронну пошту');
      isValid = false;
    }

    return isValid;
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate() || isSaved) return;

    try {
      let avatarUrl = currentUser.avatar_url ?? null;

      if (avatarFile) {
        const formData = new FormData();

        formData.append('file', avatarFile);
        formData.append('upload_preset', 'drivelog_vehicles');

        const response = await fetch(
          'https://api.cloudinary.com/v1_1/fhhwadav/image/upload',
          {
            method: 'POST',
            body: formData,
          }
        );

        if (!response.ok) {
          throw new Error('Не вдалося завантажити фотографію');
        }

        const result = await response.json();

        if (
          typeof result.secure_url !== 'string' ||
          !result.secure_url.startsWith('https://res.cloudinary.com/')
        ) {
          throw new Error('Cloudinary повернув некоректне посилання');
        }

        avatarUrl = result.secure_url;
      }

      await onSave({
        name: name.trim(),
        email: email.trim(),
        avatar_url: avatarUrl,
      });

      setIsSaved(true);

      setTimeout(() => {
        setIsSaved(false);
        onClose();
      }, 1000);
    } catch (error) {
      console.error('Помилка оновлення профілю:', error);
      alert('Не вдалося зберегти зміни профілю. Спробуйте ще раз.');
    }
  };


  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.type)) {
      alert('Дозволені формати фото: JPG, PNG, WebP.');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Максимальний розмір фотографії — 5 МБ.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarPreview(reader.result);
      }
    };

    reader.onerror = () => {
      alert('Не вдалося прочитати фотографію.');
    };

    setAvatarFile(file);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const registrationDate = userCreatedAt
    ? new Date(userCreatedAt)
    : null;

  const registrationMonth =
    registrationDate && !Number.isNaN(registrationDate.getTime())
      ? new Intl.DateTimeFormat('uk-UA', {
        month: 'long',
        year: 'numeric',
      }).format(registrationDate)
      : 'Немає даних';

  const formattedRegistrationMonth =
    registrationMonth.charAt(0).toUpperCase() +
    registrationMonth.slice(1);

  const displayName = name.trim() || 'Користувач';
  const avatarLetter = displayName.charAt(0).toUpperCase() || 'U';

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>Мій профіль</h2>
          <button className={styles.closeButton} onClick={onClose} type="button">
            <X size={20} />
          </button>
        </div>

        <div className={styles.profileCard}>
          <div className={styles.avatarWrapper}>
            <div className={styles.avatarLarge}>
              {avatarPreview || currentUser.avatar_url ? (
                <img
                  src={avatarPreview || currentUser.avatar_url || ''}
                  alt="Аватар користувача"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    borderRadius: '50%',
                  }}
                />
              ) : (
                avatarLetter
              )}
            </div>
            <label className={styles.avatarUploadBtn} title="Змінити фото">
              <Camera size={14} />
              <input type="file" accept="image/*" onChange={handleAvatarChange} hidden />
            </label>
          </div>
          <div className={styles.profileBadgeInfo}>
            <span
              className={styles.profileBadgeName}
              title={displayName}
            >
              {displayName}
            </span>
            <span className={styles.profileBadgeRole}>Власник авто</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          <div className={styles.fieldGroup}>
            <label htmlFor="profile-name">
              <User size={16} /> Ім'я
            </label>
            <input
              id="profile-name"
              type="text"
              className={`${styles.input} ${nameError ? styles.inputError : ''}`}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError('');
              }}
              placeholder="Введіть ваше ім'я"
            />
            {nameError && <span className={styles.errorText}>{nameError}</span>}
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="profile-email">
              <Mail size={16} /> Електронна пошта
            </label>
            <input
              id="profile-email"
              type="email"
              className={`${styles.input} ${emailError ? styles.inputError : ''}`}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError('');
              }}
              placeholder="example@domain.com"
            />
            {emailError && <span className={styles.errorText}>{emailError}</span>}
          </div>

          {/* Динамічна статистика профілю замість хардкоду */}
          <div className={styles.infoStats}>
            <div className={styles.statItem}>
              <Car size={18} className={styles.statIcon} />
              <div className={styles.statTextGroup}>
                <span className={styles.statTitle}>Авто у гаражі</span>
                <span className={styles.statValue}>
                  {carsCount} {getCarsLabel(carsCount)}
                </span>
              </div>
            </div>

            <div className={styles.statItem}>
              <MonitorCog size={18} className={styles.statIcon} />
              <div className={styles.statTextGroup}>
                <span className={styles.statTitle}>В DriveLog</span>
                <span className={styles.statValue}>
                  {formattedRegistrationMonth}
                </span>
              </div>
            </div>
          </div>

          {isSaved && (
            <div className={styles.successToast}>
              Зміни успішно збережено!
            </div>
          )}

          <div className={styles.actions}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Скасувати
            </button>
            <button type="submit" className={styles.saveBtn} disabled={isSaved}>
              <Save size={16} /> {isSaved ? 'Збереження...' : 'Зберегти зміни'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};