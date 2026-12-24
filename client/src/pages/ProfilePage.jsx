import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, LogOut, Mail, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { formatTimestampDate, getUserInitials } from '../utils/dateUtils.js';
import Button from '../components/common/Button.jsx';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      toast.success('Logged out successfully.');
      navigate('/login', { replace: true });
    } catch {
      toast.error('Failed to log out cleanly.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-text-primary">Profile</h2>
        <p className="mt-0.5 text-sm text-text-secondary">
          Your Sweety account details and session controls.
        </p>
      </div>

      <div className="card p-6 space-y-6">
        <div className="flex items-center gap-4">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xl font-semibold text-primary-dark"
            aria-hidden="true"
          >
            {getUserInitials(user?.name)}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold text-text-primary">{user?.name}</h3>
            <p className="truncate text-sm text-text-secondary">{user?.email}</p>
          </div>
        </div>

        <div className="divide-y divide-border border-t border-border">
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-2.5 text-sm text-text-secondary">
              <User className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Full name</span>
            </div>
            <span className="text-sm font-medium text-text-primary text-right">{user?.name}</span>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-2.5 text-sm text-text-secondary">
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Email address</span>
            </div>
            <span className="text-sm font-medium text-text-primary text-right break-all">
              {user?.email}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-2.5 text-sm text-text-secondary">
              <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Account created</span>
            </div>
            <span className="text-sm font-medium text-text-primary text-right">
              {formatTimestampDate(user?.createdAt)}
            </span>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-border">
          <Button variant="danger" onClick={handleLogout} loading={isLoggingOut}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Logout
          </Button>
        </div>
      </div>
    </div>
  );
}
