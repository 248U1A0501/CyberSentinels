import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, Sparkles, User } from 'lucide-react';
import { api } from '../services/api';

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // login | signup | forgot
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const fillDemo = () => {
    setMode('login');
    setEmail('demo@securecode.ai');
    setPassword('demo1234');
    setError('');
    setInfo('Demo credentials filled. Click Sign In to enter.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (mode !== 'forgot' && password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    if (mode === 'signup' && fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'forgot') {
        const res = await api.forgotPassword(email);
        setInfo(res.message);
      } else if (mode === 'signup') {
        const res = await api.signup({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          organization: organization.trim() || 'Independent Developer',
        });
        onAuthSuccess(res, rememberMe);
      } else {
        const res = await api.login({
          email: email.trim(),
          password,
          remember_me: rememberMe,
        });
        onAuthSuccess(res, rememberMe);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="cyber-bg"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="glass-card"
        style={{
          width: '100%',
          maxWidth: 460,
          padding: 32,
          position: 'relative',
          zIndex: 2,
          borderColor: 'rgba(0, 229, 255, 0.28)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div
            className="brand-icon"
            style={{ width: 54, height: 54, margin: '0 auto 14px', borderRadius: 16 }}
          >
            <ShieldCheck size={28} />
          </div>
          <h1
            style={{
              fontSize: 24,
              fontWeight: 800,
              background: 'linear-gradient(90deg, #FFFFFF, #00E5FF)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Welcome to SecureCode AI
          </h1>
          <p style={{ color: '#94A3B8', fontSize: 13.5, marginTop: 6 }}>
            Secure Your Code. Protect Your Future.
          </p>
          <div style={{ marginTop: 10 }}>
            <span className="badge badge-purple">
              <Sparkles size={12} /> Demo Authentication Mode
            </span>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {info && <div className="alert alert-info">{info}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {mode === 'signup' && (
            <>
              <div>
                <label style={{ fontSize: 12.5, color: '#94A3B8', display: 'block', marginBottom: 6 }}>
                  Full Name
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={16} style={{ position: 'absolute', left: 12, top: 13, color: '#64748B' }} />
                  <input
                    className="input"
                    style={{ paddingLeft: 38 }}
                    placeholder="Alex Mercer"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <label style={{ fontSize: 12.5, color: '#94A3B8', display: 'block', marginBottom: 6 }}>
                  Organization (Optional)
                </label>
                <input
                  className="input"
                  placeholder="Cyber Sentinels Lab"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                />
              </div>
            </>
          )}

          <div>
            <label style={{ fontSize: 12.5, color: '#94A3B8', display: 'block', marginBottom: 6 }}>
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: 12, top: 13, color: '#64748B' }} />
              <input
                type="email"
                className="input"
                style={{ paddingLeft: 38 }}
                placeholder="demo@securecode.ai"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <label style={{ fontSize: 12.5, color: '#94A3B8', display: 'block', marginBottom: 6 }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: 12, top: 13, color: '#64748B' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  style={{ paddingLeft: 38, paddingRight: 40 }}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: 10,
                    background: 'none',
                    border: 'none',
                    color: '#94A3B8',
                    cursor: 'pointer',
                  }}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
          )}

          {mode === 'login' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#94A3B8', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  setError('');
                  setInfo('');
                }}
                style={{ background: 'none', border: 'none', color: '#00E5FF', cursor: 'pointer', fontSize: 12.5 }}
              >
                Forgot password?
              </button>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: 4 }}>
            <KeyRound size={16} />
            {loading
              ? 'Authenticating...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'signup'
              ? 'Create Account'
              : 'Send Reset Link'}
          </button>

          {mode === 'login' && (
            <button type="button" className="btn btn-secondary" onClick={fillDemo}>
              Use Demo Credentials (demo@securecode.ai)
            </button>
          )}
        </form>

        <div style={{ marginTop: 20, textAlign: 'center', fontSize: 13, color: '#94A3B8' }}>
          {mode === 'login' ? (
            <>
              New to SecureCode AI?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                  setInfo('');
                }}
                style={{ background: 'none', border: 'none', color: '#00E5FF', cursor: 'pointer', fontWeight: 600 }}
              >
                Create account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfo('');
                }}
                style={{ background: 'none', border: 'none', color: '#00E5FF', cursor: 'pointer', fontWeight: 600 }}
              >
                Back to Sign In
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
