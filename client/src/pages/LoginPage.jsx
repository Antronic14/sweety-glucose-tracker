import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { AlertCircle, CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/common/Logo.jsx';
import Button from '../components/common/Button.jsx';
import MedicalDisclaimer from '../components/common/MedicalDisclaimer.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../services/api.js';

export default function LoginPage() {
  const { isAuthenticated, isCheckingAuth, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: { email: '', password: '' },
  });

  if (!isCheckingAuth && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const fromPath = location.state?.from?.pathname || '/dashboard';

  const onSubmit = async (values) => {
    setIsSubmitting(true);
    setServerError('');
    try {
      await login({
        email: values.email.trim(),
        password: values.password,
      });
      toast.success('Welcome back to Sweety.');
      navigate(fromPath, { replace: true });
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Invalid email or password.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-[44%] flex-col justify-between bg-primary-dark px-12 py-12 text-white">
        <Logo light />
        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            Track daily glucose readings with clarity and consistency.
          </h1>
          <p className="text-sm leading-relaxed text-teal-100">
            Record up to four structured readings each day, review daily and monthly statistics, and
            keep your personal tracking history organized in one calm workspace.
          </p>
          <ul className="space-y-3 pt-2 text-sm text-teal-50">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-200" aria-hidden="true" />
              <span>Four structured daily slots with instant validation</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-200" aria-hidden="true" />
              <span>Accurate daily, month-to-date, and previous-month reports</span>
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-teal-200" aria-hidden="true" />
              <span>Private, account-isolated storage backed by PostgreSQL</span>
            </li>
          </ul>
        </div>
        <p className="text-xs text-teal-200">
          Personal tracking tool only. Does not replace professional medical advice.
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex justify-center">
            <Logo />
          </div>

          <div className="card p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold tracking-tight text-text-primary">Sign in</h2>
              <p className="mt-1 text-sm text-text-secondary">
                Enter your email and password to access your dashboard.
              </p>
            </div>

            {serverError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-error" aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              <div>
                <label htmlFor="login-email" className="label-text">
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-invalid={errors.email ? 'true' : 'false'}
                  className={`input-field ${errors.email ? 'input-field-error' : ''}`}
                  {...register('email', {
                    required: 'Please enter your email address.',
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: 'Please enter a valid email address.',
                    },
                  })}
                />
                {errors.email && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-error">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="login-password" className="label-text">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    aria-invalid={errors.password ? 'true' : 'false'}
                    className={`input-field pr-10 ${errors.password ? 'input-field-error' : ''}`}
                    {...register('password', {
                      required: 'Please enter your password.',
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-text-secondary hover:text-text-primary"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-error">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <Button type="submit" loading={isSubmitting} className="w-full mt-2">
                Sign in
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-text-secondary">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="font-medium text-primary hover:text-primary-dark transition-colors"
              >
                Create an account
              </Link>
            </p>
          </div>

          <MedicalDisclaimer />
        </div>
      </div>
    </div>
  );
}
