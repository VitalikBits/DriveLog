import { useState } from 'react';
import authService from '../../services/authService';
import type { User } from '../../types/auth.types';

interface RegisterFormProps {
  onSwitchToLogin: () => void;
  onRegisterSuccess: (userData: User) => void;
}

export default function RegisterForm({ onSwitchToLogin, onRegisterSuccess }: RegisterFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setNameError('');
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');

    let isValid = true;

    if (!name.trim()) {
      setNameError("Будь ласка, введіть ваше ім'я");
      isValid = false;
    }

    if (!email.trim()) {
      setEmailError('Будь ласка, введіть електронну пошту');
      isValid = false;
    } else if (!email.includes('@')) {
      setEmailError('Електронна адреса має містити знак "@"');
      isValid = false;
    } else {
      const atIndex = email.indexOf('@');
      const domainPart = email.slice(atIndex + 1);
      if (!domainPart.includes('.')) {
        setEmailError('Електронна адреса має містити домен (наприклад, .com, .ua)');
        isValid = false;
      }
    }

    if (!password.length) {
      setPasswordError('Будь ласка, введіть пароль');
      isValid = false;
    } else if (password.length < 8) {
      setPasswordError('Пароль має містити щонайменше 8 символів');
      isValid = false;
    } else if (password.length > 128) {
      setPasswordError('Пароль має містити не більше 128 символів');
      isValid = false;
    }

    if (!confirmPassword.length) {
      setConfirmPasswordError('Будь ласка, підтвердіть пароль');
      isValid = false;
    } else if (password !== confirmPassword) {
      setConfirmPasswordError('Паролі не збігаються');
      isValid = false;
    }

    if (!isValid) return;

    setIsLoading(true);
    try {
      // Викликаємо реальний метод реєстрації з authService
      // Залежно від твого бекенду, об'єкт може містити name, email, password
      const result = await authService.register({
        name,
        email,
        password,
      });

      localStorage.setItem(
        'access_token',
        result.tokens.access_token
      );

      onRegisterSuccess(result.user);
    } catch (error: any) {
      console.error('Registration error:', error);

      const status = error.response?.status;
      const serverMessage = error.response?.data?.error?.message;

      if (status === 409) {
        setEmailError('Ця електронна пошта вже зареєстрована');
      } else if (status === 400 || status === 422) {
        setEmailError(
          serverMessage || 'Перевірте правильність введених даних'
        );
      } else {
        setEmailError('Не вдалося зареєструватися. Спробуйте пізніше');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-card register-card">
      <h2>Створити акаунт</h2>
      <p className="login-subtitle">Відстежуйте кожну заправку, сервіс та кілометр</p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="input-group">
          <label>Ім'я користувача<span className="required-star">*</span></label>
          <input
            type="text"
            placeholder="Введіть ім'я користувача"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError('');
            }}
            className={nameError ? 'error-field' : ''}
            disabled={isLoading}
          />
          <div className="error-container">
            {nameError && <span className="field-error">{nameError}</span>}
          </div>
        </div>

        <div className="input-group">
          <label>Електронна пошта <span className="required-star">*</span></label>
          <input
            type="text"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError('');
            }}
            className={emailError ? 'error-field' : ''}
            disabled={isLoading}
          />
          <div className="error-container">
            {emailError && <span className="field-error">{emailError}</span>}
          </div>
        </div>

        <div className="input-group">
          <label>Пароль <span className="required-star">*</span></label>
          <div className="password-wrapper">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Придумайте надійний пароль"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError) setPasswordError('');
              }}
              className={passwordError ? 'error-field' : ''}
              disabled={isLoading}
            />
            <button
              type="button"
              className="eye-btn"
              onClick={() => setShowPassword(!showPassword)}
              disabled={isLoading}
            >
              {showPassword ? "👁️" : "👁️‍🗨️"}
            </button>
          </div>
          <div className="error-container">
            {passwordError && <span className="field-error">{passwordError}</span>}
          </div>
        </div>

        <div className="input-group">
          <label>Підтвердження пароля <span className="required-star">*</span></label>
          <div className="password-wrapper">
            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Повторіть ваш пароль"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (confirmPasswordError) setConfirmPasswordError('');
              }}
              className={confirmPasswordError ? 'error-field' : ''}
              disabled={isLoading}
            />
            <button
              type="button"
              className="eye-btn"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              disabled={isLoading}
            >
              {showConfirmPassword ? "👁️" : "👁️‍🗨️"}
            </button>
          </div>
          <div className="error-container">
            {confirmPasswordError && <span className="field-error">{confirmPasswordError}</span>}
          </div>
        </div>

        <button type="submit" className="submit-btn" disabled={isLoading}>
          {isLoading ? <span className="spinner-icon"></span> : 'Зареєструватися'}
        </button>
      </form>

      <p className="switch-auth-text">
        Вже маєте акаунт?{' '}
        <button type="button" className="link-btn" onClick={onSwitchToLogin} disabled={isLoading}>
          Увійти
        </button>
      </p>
    </div>
  );
}