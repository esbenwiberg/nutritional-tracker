import { useState, useEffect } from 'react';
import type { User } from '../../types';
import { getUser, updateUser, updateUserTargets } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { SettingsSkeleton } from '../../components/Skeleton';
import './Settings.css';

export function Settings() {
  const { user: authUser, logout } = useAuth();
  const { showSuccess, showError, showWarning } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Form states
  const [displayName, setDisplayName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [units, setUnits] = useState<'metric' | 'imperial'>('metric');
  
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingTargets, setIsSavingTargets] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const userData = await getUser();
      setUser(userData);
      
      // Populate form fields
      setDisplayName(userData.displayName || '');
      setCalories(userData.targets.calories.toString());
      setProtein(userData.targets.protein.toString());
      setCarbs(userData.targets.carbs.toString());
      setFat(userData.targets.fat.toString());
      setUnits(userData.preferences.units);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load user profile';
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSavingProfile(true);

    try {
      const updated = await updateUser({
        displayName: displayName.trim() || undefined,
        preferences: { units },
      });
      setUser(updated);
      showSuccess('Profile updated successfully!');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update profile';
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const caloriesNum = parseInt(calories);
    const proteinNum = parseInt(protein);
    const carbsNum = parseInt(carbs);
    const fatNum = parseInt(fat);

    if (isNaN(caloriesNum) || caloriesNum < 0) {
      showWarning('Calories must be a valid non-negative number');
      return;
    }
    if (isNaN(proteinNum) || proteinNum < 0) {
      showWarning('Protein must be a valid non-negative number');
      return;
    }
    if (isNaN(carbsNum) || carbsNum < 0) {
      showWarning('Carbs must be a valid non-negative number');
      return;
    }
    if (isNaN(fatNum) || fatNum < 0) {
      showWarning('Fat must be a valid non-negative number');
      return;
    }

    setIsSavingTargets(true);

    try {
      const updated = await updateUserTargets({
        calories: caloriesNum,
        protein: proteinNum,
        carbs: carbsNum,
        fat: fatNum,
      });
      setUser(updated);
      showSuccess('Nutrition targets updated successfully!');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update targets';
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setIsSavingTargets(false);
    }
  };

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to log out?')) {
      try {
        await logout();
        showSuccess('Logged out successfully');
      } catch (err) {
        showError('Failed to log out');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="settings-page">
        <header className="page-header">
          <h1>Settings</h1>
        </header>
        <SettingsSkeleton />
      </div>
    );
  }

  return (
    <div className="settings-page">
      <header className="page-header">
        <h1>Settings</h1>
      </header>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {/* Profile Section */}
      <section className="settings-section">
        <h2>Profile</h2>
        <form onSubmit={handleSaveProfile}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              value={authUser?.email || user?.email || ''}
              disabled
              className="disabled"
            />
            <span className="field-hint">Email cannot be changed</span>
          </div>

          <div className="form-group">
            <label htmlFor="displayName">Display Name</label>
            <input
              type="text"
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Enter your name"
              disabled={isSavingProfile}
            />
          </div>

          <div className="form-group">
            <label htmlFor="units">Units</label>
            <select
              id="units"
              value={units}
              onChange={(e) => setUnits(e.target.value as 'metric' | 'imperial')}
              disabled={isSavingProfile}
            >
              <option value="metric">Metric (kg, cm)</option>
              <option value="imperial">Imperial (lb, in)</option>
            </select>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={isSavingProfile}
          >
            {isSavingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </section>

      {/* Nutrition Targets Section */}
      <section className="settings-section">
        <h2>Daily Nutrition Targets</h2>
        <form onSubmit={handleSaveTargets}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="calories">Calories</label>
              <input
                type="number"
                id="calories"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                min="0"
                step="50"
                disabled={isSavingTargets}
              />
            </div>

            <div className="form-group">
              <label htmlFor="protein">Protein (g)</label>
              <input
                type="number"
                id="protein"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                min="0"
                step="5"
                disabled={isSavingTargets}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="carbs">Carbs (g)</label>
              <input
                type="number"
                id="carbs"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                min="0"
                step="5"
                disabled={isSavingTargets}
              />
            </div>

            <div className="form-group">
              <label htmlFor="fat">Fat (g)</label>
              <input
                type="number"
                id="fat"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                min="0"
                step="5"
                disabled={isSavingTargets}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={isSavingTargets}
          >
            {isSavingTargets ? 'Saving...' : 'Save Targets'}
          </button>
        </form>
      </section>

      {/* Account Section */}
      <section className="settings-section">
        <h2>Account</h2>
        <button
          className="btn-logout"
          onClick={handleLogout}
        >
          Log Out
        </button>
      </section>
    </div>
  );
}

export default Settings;
