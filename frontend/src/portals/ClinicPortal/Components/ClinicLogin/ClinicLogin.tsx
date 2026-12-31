import React, { useState } from 'react';
import axios from 'axios';
import { Stethoscope, Mail, Lock, AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { API_URL } from '../../../../config/api';
import './ClinicLogin.css';

const AUTH_KEY = 'petsos_clinic_auth_v1';

export interface ClinicUser {
  id: string;
  name: string;
  email: string;
  role: string;
  practiceType?: 'stationary_clinic' | 'mobile_vet' | 'none';
  accessToken: string;
  refreshToken: string;
}

interface ClinicLoginProps {
  onLogin: (user: ClinicUser) => void;
}

export const ClinicLogin: React.FC<ClinicLoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [practiceType, setPracticeType] = useState<'stationary_clinic' | 'mobile_vet'>('stationary_clinic');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const payload = tab === 'login'
        ? { email, password }
        : { name, email, password, role: 'clinic_admin', practiceType };

      const res = await axios.post(`${API_URL}/auth/${tab === 'login' ? 'login' : 'register'}`, payload);
      const { accessToken, refreshToken } = res.data;

      if (tab === 'register' && res.data?.role !== 'clinic_admin') {
        setError('This account does not have clinic admin access.');
        return;
      }

      // Decode payload
      const jwtPayload = JSON.parse(atob(accessToken.split('.')[1]));
      const allowedRoles = ['clinic_admin', 'shelter_org', 'superadmin'];
      if (tab === 'login' && !allowedRoles.includes(jwtPayload.role)) {
        setError('This account does not have clinical or shelter medical access.');
        return;
      }

      const user: ClinicUser = {
        id: jwtPayload.sub,
        name: jwtPayload.name,
        email: jwtPayload.email,
        role: jwtPayload.role,
        practiceType: jwtPayload.practiceType || practiceType,
        accessToken,
        refreshToken,
      };
      localStorage.setItem(AUTH_KEY, JSON.stringify(user));
      onLogin(user);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Login failed. Check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="clinic-login">
      <div className="clinic-login__card">
        <div className="clinic-login__header">
          <div className="clinic-login__icon-circle">
            <Stethoscope size={30} color="#38bdf8" />
          </div>
          <h1 className="clinic-login__title">PetSOS Clinic Station</h1>
          <p className="clinic-login__subtitle">Clinical EMR, Smart Passport Scanner & Mobile Vets</p>
        </div>

        <div className="clinic-login__tabs">
          {(['login', 'register'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`clinic-login__tab ${tab === t ? 'clinic-login__tab--active' : ''}`}>
              {t === 'login' ? 'Sign In' : 'Register Clinic / Mobile Vet'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="clinic-login__form">
          {tab === 'register' && (
            <>
              <div>
                <label className="clinic-login__label clinic-login__label--practice">Practice Operational Type</label>
                <div className="clinic-login__practice-grid">
                  <button
                    type="button"
                    onClick={() => setPracticeType('stationary_clinic')}
                    className={`clinic-login__practice-btn ${practiceType === 'stationary_clinic' ? 'clinic-login__practice-btn--stationary' : ''}`}
                  >
                    <span>🏥 Physical Clinic</span>
                    <span className="clinic-login__practice-sub">Fixed Address / ICU</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPracticeType('mobile_vet')}
                    className={`clinic-login__practice-btn ${practiceType === 'mobile_vet' ? 'clinic-login__practice-btn--mobile' : ''}`}
                  >
                    <span>🚐 On-The-Move Vet</span>
                    <span className="clinic-login__practice-sub">Live GPS / House Calls</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="clinic-login__label">
                  {practiceType === 'mobile_vet' ? 'Doctor / Mobile Service Name' : 'Clinic / Practice Name'}
                </label>
                <div className="clinic-login__input-wrap">
                  <Stethoscope size={16} color="#94a3b8" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={practiceType === 'mobile_vet' ? 'Dr. Sarah Cohen — Mobile Vet Unit' : 'Carmel Veterinary Emergency Hospital'}
                    required
                    className="clinic-login__input"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="clinic-login__label">Email Address</label>
            <div className="clinic-login__input-wrap">
              <Mail size={16} color="#94a3b8" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="clinic@example.com" required className="clinic-login__input" />
            </div>
          </div>

          <div>
            <label className="clinic-login__label">Password</label>
            <div className="clinic-login__input-wrap">
              <Lock size={16} color="#94a3b8" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                minLength={8}
                className="clinic-login__input"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="clinic-login__eye-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="clinic-login__error">
              <AlertCircle size={14} /> {error}
            </div>
          )}

          <button type="submit" disabled={isLoading} className="clinic-login__submit">
            {isLoading ? 'Authenticating...' : tab === 'login' ? 'Access Clinic Portal' : 'Create Clinic Account'}
          </button>
        </form>

        <div className="clinic-login__footer">
          <a
            href="/"
            className="clinic-login__back-link"
          >
            <ArrowLeft size={14} /> Back to PetSOS Customer App
          </a>
          <p className="clinic-login__help-text">
            Don't have an account yet? Contact PetSOS to claim your clinic listing or register above.
          </p>
        </div>
      </div>
    </div>
  );
};

export function loadClinicAuth(): ClinicUser | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
