import { useState, useEffect, useMemo } from 'react';
import type { Meal } from '../../types';
import { getMeals, deleteMeal } from '../../services/api';
import { MealCard } from '../../components/MealCard';
import { MealCardSkeleton } from '../../components/Skeleton';
import { useToast } from '../../context/ToastContext';
import './History.css';

type DateFilter = 'today' | 'yesterday' | 'week' | 'custom';

export function History() {
  const { showSuccess, showError } = useToast();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<DateFilter>('today');
  const [customDate, setCustomDate] = useState<string>('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const getDateRange = (filter: DateFilter, custom?: string): { startDate: string; endDate: string } => {
    const now = new Date();
    let start: Date;
    let end: Date;

    switch (filter) {
      case 'today':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        end = new Date(start);
        end.setDate(end.getDate() + 1);
        break;
      case 'yesterday':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        break;
      case 'custom':
        if (custom) {
          start = new Date(custom);
          start.setHours(0, 0, 0, 0);
          end = new Date(start);
          end.setDate(end.getDate() + 1);
        } else {
          start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          end = new Date(start);
          end.setDate(end.getDate() + 1);
        }
        break;
      default:
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        end = new Date(start);
        end.setDate(end.getDate() + 1);
    }

    return {
      startDate: start.toISOString(),
      endDate: end.toISOString(),
    };
  };

  useEffect(() => {
    loadMeals();
  }, [dateFilter, customDate]);

  const loadMeals = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const { startDate, endDate } = getDateRange(dateFilter, customDate);
      const data = await getMeals(startDate, endDate);
      setMeals(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load meals';
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    // Optimistic update - remove from UI immediately
    const mealToDelete = meals.find(m => m._id === id);
    setMeals(meals.filter(m => m._id !== id));
    setDeletingId(id);

    try {
      await deleteMeal(id);
      showSuccess('Meal deleted successfully');
    } catch (err) {
      // Restore the meal on error
      if (mealToDelete) {
        setMeals(prev => [...prev, mealToDelete].sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        ));
      }
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete meal';
      showError(errorMessage);
    } finally {
      setDeletingId(null);
    }
  };

  const handleDateFilterChange = (filter: DateFilter) => {
    setDateFilter(filter);
    if (filter !== 'custom') {
      setCustomDate('');
    }
  };

  const handleCustomDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomDate(e.target.value);
    setDateFilter('custom');
  };

  // Group meals by date
  const groupedMeals = useMemo(() => {
    const groups: Record<string, Meal[]> = {};
    
    meals.forEach(meal => {
      const date = new Date(meal.timestamp).toLocaleDateString([], {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(meal);
    });

    return groups;
  }, [meals]);

  // Calculate daily totals
  const dailyTotals = useMemo(() => {
    const totals: Record<string, { calories: number; protein: number; carbs: number; fat: number }> = {};
    
    Object.entries(groupedMeals).forEach(([date, dateMeals]) => {
      totals[date] = dateMeals.reduce(
        (acc, meal) => ({
          calories: acc.calories + meal.totals.calories,
          protein: acc.protein + meal.totals.protein,
          carbs: acc.carbs + meal.totals.carbs,
          fat: acc.fat + meal.totals.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      );
    });

    return totals;
  }, [groupedMeals]);

  const getFilterLabel = () => {
    switch (dateFilter) {
      case 'today':
        return 'Today';
      case 'yesterday':
        return 'Yesterday';
      case 'week':
        return 'Last 7 Days';
      case 'custom':
        return customDate ? new Date(customDate).toLocaleDateString() : 'Select Date';
      default:
        return 'Today';
    }
  };

  return (
    <div className="history-page">
      <header className="page-header">
        <h1>Meal History</h1>
      </header>

      <div className="date-filters">
        <button
          className={`filter-btn ${dateFilter === 'today' ? 'active' : ''}`}
          onClick={() => handleDateFilterChange('today')}
        >
          Today
        </button>
        <button
          className={`filter-btn ${dateFilter === 'yesterday' ? 'active' : ''}`}
          onClick={() => handleDateFilterChange('yesterday')}
        >
          Yesterday
        </button>
        <button
          className={`filter-btn ${dateFilter === 'week' ? 'active' : ''}`}
          onClick={() => handleDateFilterChange('week')}
        >
          Week
        </button>
        <div className="custom-date-wrapper">
          <input
            type="date"
            value={customDate}
            onChange={handleCustomDateChange}
            className={`date-input ${dateFilter === 'custom' ? 'active' : ''}`}
          />
        </div>
      </div>

      {error && !isLoading && (
        <div className="error-message">
          {error}
          <button onClick={loadMeals}>Retry</button>
        </div>
      )}

      {isLoading ? (
        <div className="loading-state">
          <MealCardSkeleton />
          <MealCardSkeleton />
          <MealCardSkeleton />
        </div>
      ) : meals.length === 0 ? (
        <div className="empty-state">
          <svg
            className="empty-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <h2>No Meals Found</h2>
          <p>No meals recorded for {getFilterLabel().toLowerCase()}.</p>
        </div>
      ) : (
        <div className="meals-by-date">
          {Object.entries(groupedMeals).map(([date, dateMeals]) => (
            <div key={date} className="date-group">
              <div className="date-header">
                <h2>{date}</h2>
                <div className="date-totals">
                  <span>{dailyTotals[date].calories} cal</span>
                  <span>{dailyTotals[date].protein}g P</span>
                  <span>{dailyTotals[date].carbs}g C</span>
                  <span>{dailyTotals[date].fat}g F</span>
                </div>
              </div>
              <div className="date-meals">
                {dateMeals.map(meal => (
                  <MealCard
                    key={meal._id}
                    meal={meal}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default History;
