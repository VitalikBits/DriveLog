import React, { useState, useEffect } from 'react';
import { X, User, Mail, Car, Save, Camera } from 'lucide-react';
import styles from './ProfileModal.module.css';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: {
    name: string;
    email: string;
  };
  onSave: (updatedUser: { name: string; email: string }) => void;
  carsCount?: number; // Динамічна кількість автомобілів у гаражі
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSave,
  carsCount = 0,
}) => {
  const [name, setName] = useState(currentUser.name);
  const [email, setEmail] = useState(currentUser.email);

  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    setName(currentUser.name);
    setEmail(currentUser.email);
    setNameError('');
    setEmailError('');
  }, [currentUser, isOpen]);

  if (!isOpen) return null;

  const validate = () => {
    let isValid = true;
    setNameError('');
    setEmailError('');

    if (!name.trim()) {
      setNameError("Будь ласка, вкажіть ім'я");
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onSave({ name: name.trim(), email: email.trim() });

    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 1000);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      // Тут буде логіка завантаження аватара на бекенд
    }
  };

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
              {avatarLetter}
            </div>
            <label className={styles.avatarUploadBtn} title="Змінити фото">
              <Camera size={14} />
              <input type="file" accept="image/*" onChange={handleAvatarChange} hidden />
            </label>
          </div>
          <div className={styles.profileBadgeInfo}>
            <span className={styles.profileBadgeName}>{displayName}</span>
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
                <span className={styles.statValue}>{carsCount} {carsCount === 1 ? 'автомобіль' : 'автомобілів'}</span>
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