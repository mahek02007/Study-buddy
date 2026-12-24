import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  User,
  UserPlus,
} from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout.jsx';
import { Button } from '../components/common/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { extractApiError } from '../services/axiosClient.js';
import { cn } from '../utils/cn.js';

const EDUCATION_LEVELS = [
  { value: 'SCHOOL', label: 'School' },
  { value: 'COLLEGE', label: 'College' },
  { value: 'COMPETITIVE', label: 'Competitive Exam' },
];

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [educationLevel, setEducationLevel] = useState('COLLEGE');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const nextFieldErrors = {};
    if (name.trim().length < 2) {
      nextFieldErrors.name = 'Name must be at least 2 characters.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextFieldErrors.email = 'Please enter a valid email address.';
    }
    if (password.length < 8) {
      nextFieldErrors.password = 'Password must be at least 8 characters.';
    }
    if (password !== confirmPassword) {
      nextFieldErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        educationLevel,
      });
      navigate('/', { replace: true });
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to create your account.');
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join LearnSphere to keep your subjects, quizzes, and study streaks organized."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-lavender-600 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-peach-200 bg-peach-50 px-4 py-3 text-sm font-semibold text-ink-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="register-name" className="block text-xs font-bold text-ink-700">
            Full name
          </label>
          <div className="relative mt-1.5">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="w-full rounded-2xl border border-lavender-200 bg-cream-50/50 py-3 pl-10 pr-4 text-sm font-semibold text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender-100"
            />
          </div>
          {fieldErrors.name && (
            <p className="mt-1 text-xs font-bold text-peach-500">{fieldErrors.name}</p>
          )}
        </div>

        <div>
          <label htmlFor="register-email" className="block text-xs font-bold text-ink-700">
            Email address
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.edu"
              className="w-full rounded-2xl border border-lavender-200 bg-cream-50/50 py-3 pl-10 pr-4 text-sm font-semibold text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender-100"
            />
          </div>
          {fieldErrors.email && (
            <p className="mt-1 text-xs font-bold text-peach-500">{fieldErrors.email}</p>
          )}
        </div>

        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold text-ink-700">
            <GraduationCap className="h-4 w-4 text-lavender-600" />
            Education level
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {EDUCATION_LEVELS.map((level) => (
              <button
                key={level.value}
                type="button"
                onClick={() => setEducationLevel(level.value)}
                className={cn(
                  'rounded-2xl border px-2 py-2.5 text-xs font-bold transition-all cursor-pointer',
                  educationLevel === level.value
                    ? 'border-lavender-500 bg-lavender-100 text-lavender-600 shadow-soft'
                    : 'border-lavender-100 bg-white text-ink-700 hover:bg-cream-100',
                )}
              >
                {level.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="register-password" className="block text-xs font-bold text-ink-700">
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
                className="w-full rounded-2xl border border-lavender-200 bg-cream-50/50 py-3 pl-10 pr-10 text-sm font-semibold text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-500 hover:text-ink-900 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs font-bold text-peach-500">{fieldErrors.password}</p>
            )}
          </div>

          <div>
            <label htmlFor="register-confirm" className="block text-xs font-bold text-ink-700">
              Confirm password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
              <input
                id="register-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full rounded-2xl border border-lavender-200 bg-cream-50/50 py-3 pl-10 pr-4 text-sm font-semibold text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender-100"
              />
            </div>
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-xs font-bold text-peach-500">{fieldErrors.confirmPassword}</p>
            )}
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          <UserPlus className="h-4 w-4" />
          {submitting ? 'Creating account...' : 'Create Account'}
        </Button>
      </form>
    </AuthLayout>
  );
};
