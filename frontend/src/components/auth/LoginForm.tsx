import { useState } from 'react';
import authService from '../../services/authService';

import type { User } from '../../types/auth.types';

interface LoginFormProps {
  onSwitchToRegister: () => void;
  onLoginSuccess: (userData: User) => void;
}

export default function LoginForm({ onSwitchToRegister, onLoginSuccess }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let isValid = true;

    setEmailError('');
    setPasswordError('');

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

    if (!password.trim()) {
      setPasswordError('Будь ласка, введіть пароль');
      isValid = false;
    } else if (password.length < 6) {
      setPasswordError('Пароль має містити щонайменше 6 символів');
      isValid = false;
    }

    if (!isValid) return;

    setIsLoading(true);
    try {
      const result = await authService.login({ email, password });

      localStorage.setItem(
        'access_token',
        result.tokens.access_token
      );

      onLoginSuccess(result.user);
    } catch (error: any) {
      console.error('Login error:', error);

      const status = error.response?.status;

      if (status === 401) {
        setPasswordError('Неправильна електронна пошта або пароль');
      } else if (status === 400 || status === 422) {
        setPasswordError('Перевірте правильність введених даних');
      } else {
        setPasswordError('Не вдалося увійти. Спробуйте пізніше');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-card">
      <h2>Увійти в акаунт</h2>
      <p className="login-subtitle">Введіть свої дані для продовження</p>

      <form onSubmit={handleSubmit} noValidate>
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
              placeholder="••••••••"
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

        <button type="submit" className="submit-btn" disabled={isLoading}>
          {isLoading ? <span className="spinner-icon"></span> : 'Увійти'}
        </button>
      </form>

      <p className="switch-auth-text">
        Ще не маєте акаунту?{' '}
        <button type="button" className="link-btn" onClick={onSwitchToRegister} disabled={isLoading}>
          Зареєструватися
        </button>
      </p>
    </div>
  );
}