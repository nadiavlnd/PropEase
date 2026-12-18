import React, { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import axios from 'axios';

const API_URL = 'http://localhost:8000';

const roleConfig = {
  renter: {
    title: 'Welcome Back!',
    subtitle: 'Find the perfect place to stay for your new journey.',
    role: 'Renter',
    color: '#315f50',
    light: '#edf3ef',
    icon: '⌂',
  },
  owner: {
    title: 'Welcome, Owner!',
    subtitle: 'Manage your properties and rental inquiries with ease.',
    role: 'Owner',
    color: '#315f50',
    light: '#edf3ef',
    icon: '⌂',
  },
  admin: {
    title: 'Administrator Login',
    subtitle: 'Manage users and activity on the PropEase platform.',
    role: 'Admin',
    color: '#41485a',
    light: '#eff0f4',
    icon: '✦',
  },
};

const Login = () => {
  const { role } = useParams();
  const navigate = useNavigate();

  const normalizedRole = role?.toLowerCase();
  const config = roleConfig[normalizedRole];

  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!config) {
    return (
      <div className="auth-error">
        <h2>Page not found</h2>
        <Link to="/">Return to the main page</Link>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError('');
    setLoading(true);

    try {
      const res = await axios.post(
        `${API_URL}/api/user/login`,
        {
          email: form.email.trim(),
          password: form.password,
        }
      );

      if (!res.data.success) {
        setError(res.data.message || 'Login failed.');
        return;
      }

      const user = res.data.user;
      const token = res.data.token;

      if (!user || !token) {
        setError('Login data is incomplete. Please try again.');
        return;
      }

      if (user.type?.toLowerCase() !== normalizedRole) {
        setError(
          `This account is listed as ${user.type}. Please use the appropriate login page.`
        );
        return;
      }

      if (
        user.type?.toLowerCase() === 'owner' &&
        user.granted !== 'granted'
      ) {
        setError(
          'Your Owner account is still awaiting Admin approval.'
        );
        return;
      }

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));

      switch (user.type.toLowerCase()) {
        case 'admin':
          navigate('/admin', { replace: true });
          break;

        case 'owner':
          navigate('/owner', { replace: true });
          break;

        case 'renter':
          navigate('/renter', { replace: true });
          break;

        default:
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setError('Account role not recognized.');
      }

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Email or password is incorrect.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="auth-page"
      style={{
        '--accent': config.color,
        '--accent-light': config.light,
      }}
    >

      {/* LEFT PANEL */}
      <section className="auth-visual">
        <Link to="/" className="auth-brand">
          <span className="brand-symbol">P</span>
          <span>PropEase</span>
        </Link>
        <div className="visual-content">
          <span className="visual-tag">
            YOUR PROPERTY PARTNER
          </span>
          <h1>
            Find a Place.
            <br />
            Feel at Home.
          </h1>
          <p>
            Discover, manage, and enjoy a simpler
            property experience with PropEase.
          </p>
          <div className="visual-image">
            <img
              src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200"
              alt="Modern luxury house"
            />
            <div className="image-caption">
              <span>Discover your next home</span>
              <strong>Live better with PropEase.</strong>
            </div>
          </div>
        </div>
        <div className="visual-footer">
          © 2026 PropEase. All rights reserved.
        </div>
      </section>

      {/* RIGHT PANEL */}
      <section className="auth-form-area">
        <div className="auth-form-wrapper">
          <Link to="/" className="back-home">
            <span>←</span> Back to Home
          </Link>

          <div className="auth-heading">
            <div
              className="role-icon"
              style={{
                background: config.light,
                color: config.color,
              }}
            >
              {config.icon}
            </div>
            <span className="eyebrow">
              {config.role} ACCOUNT
            </span>
            <h2>{config.title}</h2>
            <p>{config.subtitle}</p>
          </div>

          {/* ROLE SWITCH */}
          <div className="role-switch">
            <Link
              to="/login/renter"
              className={normalizedRole === 'renter' ? 'active' : ''}
            >
              Renter
            </Link>

            <Link
              to="/login/owner"
              className={normalizedRole === 'owner' ? 'active' : ''}
            >
              Owner
            </Link>

            <Link
              to="/login/admin"
              className={normalizedRole === 'admin' ? 'active' : ''}
            >
              Admin
            </Link>
          </div>

          {/* LOGIN FORM */}
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="login-email">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                placeholder="name@example.com (admin@propease.com)"
                value={form.email}
                onChange={(e) =>
                  setForm({
                    ...form,
                    email: e.target.value,
                  })
                }
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="login-password">
                Password
              </label>
              <div className="password-wrapper">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password (PropEaseAdmin2026!Secure)"
                  value={form.password}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      password: e.target.value,
                    })
                  }
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
              <div className="auth-error-message" role="alert">
                <span>!</span>
                {error}
              </div>
            )}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Sign In'}
              {!loading && <span>→</span>}
            </button>
          </form>

          {/* REGISTER LINK */}
          {normalizedRole !== 'admin' ? (

            <p className="auth-bottom">
              Don't have an account yet?
              {' '}
              <Link to="/register">Create Account</Link>
            </p>
          ) : (
            <p className="auth-bottom">
              Page for administrators only.
            </p>
          )}

          <div className="auth-security">
            <span>🔒</span>
            Your information is protected and secure.
          </div>
        </div>
      </section>
    </div>
  );
};

export default Login;