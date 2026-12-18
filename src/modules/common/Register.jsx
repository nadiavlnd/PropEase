import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const API_URL = 'http://localhost:8000';

const Register = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    type: 'Renter',
  });

  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError('');
    setSuccess('');

    const name = form.name.trim();
    const email = form.email.trim();

    if (!name) {
      setError('Full name must be provided.');
      return;
    }

    if (form.password.length < 6) {
      setError('The password must consist of at least 6 characters.');
      return;
    }

    if (form.password !== confirmPassword) {
      setError('Password confirmation does not match.');
      return;
    }

    setLoading(true);

    try {
      const res = await axios.post(
        `${API_URL}/api/user/register`,
        {
          name,
          email,
          password: form.password,
          type: form.type,
        }
      );

      if (!res.data.success) {
        setError(res.data.message || 'Registration failed.');
        return;
      }

      setSuccess(
        res.data.message || 'Registration successful. Please log in.'
      );

      const loginPath =
        form.type === 'Owner'
          ? '/login/owner'
          : '/login/renter';

      setTimeout(() => {
        navigate(loginPath, { replace: true });
      }, 1200);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Registration failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page register-page">

      {/* LEFT PANEL */}
      <section className="auth-visual">

        <Link to="/" className="auth-brand">
          <span className="brand-symbol">P</span>
          <span>PropEase</span>
        </Link>

        <div className="visual-content">

          <span className="visual-tag">
            START YOUR JOURNEY
          </span>

          <h1>
            Your Next
            <br />
            Chapter Starts Here.
          </h1>

          <p>
            Join PropEase and enjoy an easier experience
            searching for and managing properties.
          </p>

          <div className="visual-image">

            <img
              src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200"
              alt="Modern residential property"
            />

            <div className="image-caption">
              <span>Find your perfect space</span>
              <strong>A better way to live.</strong>
            </div>

          </div>

        </div>

        <div className="visual-footer">
          © 2026 PropEase. All rights reserved.
        </div>

      </section>

      {/* RIGHT PANEL */}
      <section className="auth-form-area">

        <div className="auth-form-wrapper register-form-wrapper">

          <Link to="/" className="back-home">
            <span>←</span> Back to Home
          </Link>

          <div className="auth-heading">

            <div className="role-icon register-role-icon">
              +
            </div>

            <span className="eyebrow">
              CREATE YOUR ACCOUNT
            </span>

            <h2>Create an Account</h2>

            <p>
              Register your account to start using PropEase.
            </p>

          </div>

          {/* REGISTER FORM */}
          <form onSubmit={handleSubmit} className="auth-form">

            {/* FULL NAME */}
            <div className="form-group">

              <label htmlFor="register-name">
                Full Name
              </label>

              <input
                id="register-name"
                type="text"
                placeholder="Enter your full name"
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value,
                  })
                }
                autoComplete="name"
                required
              />

            </div>

            {/* EMAIL */}
            <div className="form-group">

              <label htmlFor="register-email">
                Email Address
              </label>

              <input
                id="register-email"
                type="email"
                placeholder="name@example.com"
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

            {/* ACCOUNT TYPE */}
            <div className="form-group">

              <label htmlFor="register-type">
                Account Type
              </label>

              <select
                id="register-type"
                value={form.type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    type: e.target.value,
                  })
                }
              >
                <option value="Renter">
                  Renter - Searching for Property
                </option>

                <option value="Owner">
                  Owner - Managing Properties
                </option>

              </select>

              <small className="register-hint">
                Choose the account type that suits your needs.
              </small>

            </div>

            {/* PASSWORD */}
            <div className="form-group">

              <label htmlFor="register-password">
                Password
              </label>

              <div className="password-wrapper">

                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      password: e.target.value,
                    })
                  }
                  autoComplete="new-password"
                  minLength={6}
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

            {/* CONFIRM PASSWORD */}
            <div className="form-group">

              <label htmlFor="confirm-password">
                Confirm Password
              </label>

              <div className="password-wrapper">

                <input
                  id="confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) =>
                    setConfirmPassword(e.target.value)
                  }
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label={
                    showConfirmPassword
                      ? 'Hide password confirmation'
                      : 'Show password confirmation'
                  }
                >
                  {showConfirmPassword ? 'Hide' : 'Show'}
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

            {/* SUCCESS MESSAGE */}
            {success && (
              <div className="register-success-message" role="status">
                <span>✓</span>
                {success}
              </div>
            )}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              className="auth-submit"
              disabled={loading || !!success}
            >
              {loading
                ? 'Creating Account...'
                : success
                  ? 'Registration Successful'
                  : 'Create Account'}

              {!loading && !success && <span>→</span>}
            </button>

          </form>

          {/* LOGIN LINK */}
          <p className="auth-bottom">
            Already have an account?
            {' '}
            <Link to="/login/renter">
              Sign In
            </Link>
          </p>

          <div className="auth-security">
            <span>🔒</span>
            Your information is protected and secure.
          </div>
        </div>
      </section>
    </div>
  );
};

export default Register;