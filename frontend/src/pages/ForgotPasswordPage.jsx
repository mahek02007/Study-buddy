import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info, Mail, Send } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout.jsx';
import { Button } from '../components/common/Button.jsx';

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [validationError, setValidationError] = useState('');
  const [showUnavailableNotice, setShowUnavailableNotice] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');
    setShowUnavailableNotice(false);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setValidationError('Please enter a valid email address.');
      return;
    }

    setShowUnavailableNotice(true);
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the email associated with your LearnSphere account."
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-bold text-lavender-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="flex items-start gap-2.5 rounded-2xl border border-cream-200 bg-cream-100 px-4 py-3 text-xs font-medium leading-relaxed text-ink-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-peach-500" />
          <p>
            <strong>UI preview:</strong> Email-based password reset delivery is not yet connected
            to an email service on the backend.
          </p>
        </div>

        <div>
          <label htmlFor="forgot-email" className="block text-xs font-bold text-ink-700">
            Account email
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.edu"
              className="w-full rounded-2xl border border-lavender-200 bg-cream-50/50 py-3 pl-10 pr-4 text-sm font-semibold text-ink-900 placeholder:text-ink-300 focus:border-lavender-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender-100"
            />
          </div>
          {validationError && (
            <p className="mt-1 text-xs font-bold text-peach-500">{validationError}</p>
          )}
        </div>

        {showUnavailableNotice && (
          <div
            role="status"
            className="rounded-2xl border border-lavender-200 bg-lavender-50 px-4 py-3 text-xs font-semibold leading-relaxed text-ink-700"
          >
            No email was sent because SMTP / password-reset tokens are not implemented yet. You can
            return to sign in or register a new account.
          </div>
        )}

        <Button type="submit" size="lg" className="w-full">
          <Send className="h-4 w-4" />
          Request Reset Link
        </Button>
      </form>
    </AuthLayout>
  );
};
