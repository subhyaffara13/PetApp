import React, { useState } from 'react';
import axios from 'axios';
import { Scissors, Mail, Lock, AlertCircle, ArrowLeft, Eye, EyeOff, Sparkles } from 'lucide-react';
import { API_URL } from '../../../../config/api';
import './GroomerLogin.css';

const AUTH_KEY = 'petsos_groomer_auth_v1';

export interface GroomerUser {
  id: string;
  name: string;
  email: string;
  role: string;
  accessToken: string;
  refreshToken: string;
}

interface GroomerLoginProps {
  onLogin: (user: GroomerUser) => void;
}

export const GroomerLogin: React.FC<GroomerLoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [tab, setTab] = useState<'login' | 'register'>('login');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const payload = tab === 'login'
        ? { email, password }
        : { name, email, password, role: 'groomer' };

      const res = await axios.post(`${API_URL}/auth/${tab === 'login' ? 'login' : 'register'}`, payload);
      const { accessToken, refreshToken } = res.data;
      const jwtPayload = JSON.parse(atob(accessToken.split('.')[1]));

      const allowedRoles = ['groomer', 'superadmin'];
      if (tab === 'login' && !allowedRoles.includes(jwtPayload.role)) {
        setError('This account does not have groomer pro access.');
        return;
      }

      const user: GroomerUser = {
        id: jwtPayload.sub,
        name: jwtPayload.name || name || 'Pet Stylist',
        email: jwtPayload.email,
        role: jwtPayload.role,
        accessToken,
        refreshToken,
      };
      localStorage.setItem(AUTH_KEY, JSON.stringify(user));
      onLogin(user);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="groomer-login">
      <div className="groomer-login__card">
        <div className="groomer-login__header">
          <div className="groomer-login__icon-circle">
            <Scissors size={30} color="#c084fc" />
          </div>
          <h1 className="groomer-login__title">PetSOS Groomer Pro Portal</h1>
          <p className="groomer-login__subtitle">Salon & Spa Queue, Health Logs & Tax Invoicing</p>
        </div>

        <div className="groomer-login__tabs">
          {(['login', 'register'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`groomer-login__tab ${tab === t ? 'groomer-login__tab--active' : ''}`}
            >
              {t === 'login' ? 'Sign In' : 'Register Grooming Salon'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="groomer-login__form">
          {tab === 'register' && (
            <div>
              <label className="groomer-login__label">Salon / Stylist Name</label>
              <div className="groomer-login__input-wrap">
                <Sparkles size={16} color="#94a3b8" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Pawfect Cut Studio"
                  required
                  className="groomer-login__input"
                />
              </div>
            </div>
          )}

          <div>
            <label className="groomer-login__label">Email Address</label>
            <div className="groomer-login__input-wrap">
              <Mail size={16} color="#94a3b8" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="groomer@salon.com"
                required
                className="groomer-login__input"
              />
            </div>
          </div>

          <div>
            <label className="groomer-login__label">Password</label>
            <div className="groomer-login__input-wrap">
              <Lock size={16} color="#94a3b8" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (min 8 chars)"
                required
                minLength={8}
                className="groomer-login__input"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="groomer-login__eye-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="groomer-login__error">
              <AlertCircle size={14} /> {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="groomer-login__submit"
          >
            {isLoading ? 'Authenticating...' : tab === 'login' ? 'Access Groomer Portal' : 'Create Groomer Account'}
          </button>
        </form>

        <div className="groomer-login__footer">
          <a
            href="/"
            className="groomer-login__back-link"
          >
            <ArrowLeft size={14} /> Back to PetSOS Customer App
          </a>
          <p className="groomer-login__help-text">
            Don't have access? Register your salon above or contact PetSOS support.
          </p>
        </div>
      </div>
    </div>
  );
};

export function loadGroomerAuth(): GroomerUser | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function logoutGroomer(): void {
  try {
    localStorage.removeItem(AUTH_KEY);
  } catch {}
}
