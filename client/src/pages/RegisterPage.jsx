import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { AlertCircle, CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/common/Logo.jsx';
import Button from '../components/common/Button.jsx';
import MedicalDisclaimer from '../components/common/MedicalDisclaimer.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../services/api.js';

export default function RegisterPage() {
  const { isAuthenticated, isCheckingAuth, register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  if (!isCheckingAuth && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const passwordValue = watch('password');

  const onSubmit = async (values) => {
    setIsSubmitting(true);
    setServerError('');
    try {
      await registerUser({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      toast.success('Account created successfully.');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Could not create account. Please try again.'));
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
            Start building a reliable personal glucose log.
          </h1>
          <p className="text-sm leading-relaxed text-teal-100">
            Create your private Sweety account to record daily measurements, review historical
            trends, and inspect exact daily and monthly statistics.
          </p>
          <ul className="space-y-3 pt-2 text-sm text-teal-50">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-200" aria-hidden="true" />
              <span>Secure HttpOnly cookie authentication</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-200" aria-hidden="true" />
              <span>Strong bcrypt password hashing</span>
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-teal-200" aria-hidden="true" />
              <span>Your readings remain strictly private to your account</span>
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
              <h2 className="text-2xl font-semibold tracking-tight text-text-primary">
                Create account
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Set up your personal Sweety glucose tracker.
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
                <label htmlFor="register-name" className="label-text">
                  Full name
                </label>
                <input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  aria-invalid={errors.name ? 'true' : 'false'}
                  className={`input-field ${errors.name ? 'input-field-error' : ''}`}
                  {...register('name', {
                    validate: (val) => {
                      const trimmed = String(val || '').trim();
                      if (!trimmed) return 'Name is required.';
                      if (trimmed.length > 100) return 'Name must be at most 100 characters.';
                      return true;
                    },
                  })}
                />
                {errors.name && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-error">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="register-email" className="label-text">
                  Email address
                </label>
                <input
                  id="register-email"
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
                <label htmlFor="register-password" className="label-text">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    aria-invalid={errors.password ? 'true' : 'false'}
                    className={`input-field pr-10 ${errors.password ? 'input-field-error' : ''}`}
                    {...register('password', {
                      required: 'Password is required.',
                      minLength: {
                        value: 8,
                        message: 'Password must be at least 8 characters.',
                      },
                      validate: (val) =>
                        new TextEncoder().encode(val || '').length <= 72 ||
                        'Password must not exceed 72 bytes.',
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

              <div>
                <label htmlFor="register-confirm-password" className="label-text">
                  Confirm password
                </label>
                <input
                  id="register-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  aria-invalid={errors.confirmPassword ? 'true' : 'false'}
                  className={`input-field ${errors.confirmPassword ? 'input-field-error' : ''}`}
                  {...register('confirmPassword', {
                    required: 'Please confirm your password.',
                    validate: (val) => val === passwordValue || 'Passwords do not match.',
                  })}
                />
                {errors.confirmPassword && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-error">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <Button type="submit" loading={isSubmitting} className="w-full mt-2">
                Create account
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-text-secondary">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-medium text-primary hover:text-primary-dark transition-colors"
              >
                Sign in
              </Link>
            </p>
          </div>

          <MedicalDisclaimer />
        </div>
      </div>
    </div>
  );
}
