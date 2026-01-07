import React, { useState, useEffect, useCallback } from 'react';
import { getAnalytics, getActivities } from '../../services/api';
import type { AnalyticsResponse, Activity } from '../../types';
import { MacroChart, TrendChart, MicrobiomeChart } from '../../components/Charts';
import { TrendSummary } from '../../components/Analytics';
import { ActivityLog } from '../../components/ActivityLog';
import { DataExport } from '../../components/DataExport';
import { AnalyticsSkeleton } from '../../components/Skeleton';
import { useToast } from '../../context/ToastContext';
import './Analytics.css';

type Period = 'day' | 'week' | 'month';

export const Analytics: React.FC = () => {
  const { showSuccess, showError } = useToast();
  const [period, setPeriod] = useState<Period>('week');
  const [referenceDate, setReferenceDate] = useState(new Date());
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'activities' | 'export'>('overview');

  const fetchAnalytics = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await getAnalytics(period, referenceDate.toISOString());
      setAnalytics(data);

      // Also fetch activities for the same period
      const activitiesData = await getActivities(data.startDate, data.endDate);
      setActivities(activitiesData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load analytics';
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [period, referenceDate, showError]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const navigatePeriod = (direction: 'prev' | 'next') => {
    const newDate = new Date(referenceDate);
    const offset = direction === 'prev' ? -1 : 1;

    switch (period) {
      case 'day':
        newDate.setDate(newDate.getDate() + offset);
        break;
      case 'week':
        newDate.setDate(newDate.getDate() + offset * 7);
        break;
      case 'month':
        newDate.setMonth(newDate.getMonth() + offset);
        break;
    }

    setReferenceDate(newDate);
  };

  const handleActivityAdded = (activity: Activity) => {
    setActivities((prev) => [activity, ...prev]);
    showSuccess('Activity logged successfully');
  };

  const handleActivityDeleted = (activityId: string) => {
    setActivities((prev) => prev.filter((a) => a._id !== activityId));
    showSuccess('Activity deleted');
  };

  const formatPeriodLabel = (): string => {
    if (!analytics) return '';

    const start = new Date(analytics.startDate);
    const end = new Date(analytics.endDate);

    if (period === 'day') {
      return start.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    }

    if (period === 'week') {
      return `${start.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })} - ${end.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })}`;
    }

    return start.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  };

  if (isLoading && !analytics) {
    return (
      <div className="analytics-page">
        <header className="analytics-header">
          <h1>Analytics & Insights</h1>
          <p className="analytics-subtitle">
            Track your nutrition trends and progress over time
          </p>
        </header>
        <AnalyticsSkeleton />
      </div>
    );
  }

  return (
    <div className="analytics-page">
      <header className="analytics-header">
        <h1>Analytics & Insights</h1>
        <p className="analytics-subtitle">
          Track your nutrition trends and progress over time
        </p>
      </header>

      {/* Period Selector */}
      <div className="period-controls">
        <div className="period-selector">
          {(['day', 'week', 'month'] as Period[]).map((p) => (
            <button
              key={p}
              className={`period-btn ${period === p ? 'active' : ''}`}
              onClick={() => setPeriod(p)}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>

        <div className="period-navigation">
          <button
            className="nav-btn"
            onClick={() => navigatePeriod('prev')}
            aria-label="Previous period"
          >
            ←
          </button>
          <span className="period-label">{formatPeriodLabel()}</span>
          <button
            className="nav-btn"
            onClick={() => navigatePeriod('next')}
            aria-label="Next period"
            disabled={referenceDate >= new Date()}
          >
            →
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="tab-navigation">
        <button
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          📊 Overview
        </button>
        <button
          className={`tab-btn ${activeTab === 'activities' ? 'active' : ''}`}
          onClick={() => setActiveTab('activities')}
        >
          🏃 Activities
        </button>
        <button
          className={`tab-btn ${activeTab === 'export' ? 'active' : ''}`}
          onClick={() => setActiveTab('export')}
        >
          📥 Export
        </button>
      </div>

      {error && <div className="analytics-error">{error}</div>}

      {activeTab === 'overview' && analytics && (
        <div className="analytics-content">
          {/* Summary Cards */}
          <div className="summary-cards">
            <div className="summary-card">
              <span className="summary-icon">🔥</span>
              <div className="summary-data">
                <span className="summary-value">
                  {analytics.totals.calories.toLocaleString()}
                </span>
                <span className="summary-label">Total Calories</span>
              </div>
              <span className="summary-avg">
                {analytics.averages.caloriesPerDay}/day avg
              </span>
            </div>

            <div className="summary-card">
              <span className="summary-icon">🥩</span>
              <div className="summary-data">
                <span className="summary-value">{analytics.totals.protein}g</span>
                <span className="summary-label">Total Protein</span>
              </div>
              <span className="summary-avg">
                {analytics.averages.proteinPerDay}g/day avg
              </span>
            </div>

            <div className="summary-card">
              <span className="summary-icon">🍞</span>
              <div className="summary-data">
                <span className="summary-value">{analytics.totals.carbs}g</span>
                <span className="summary-label">Total Carbs</span>
              </div>
              <span className="summary-avg">
                {analytics.averages.carbsPerDay}g/day avg
              </span>
            </div>

            <div className="summary-card">
              <span className="summary-icon">🥑</span>
              <div className="summary-data">
                <span className="summary-value">{analytics.totals.fat}g</span>
                <span className="summary-label">Total Fat</span>
              </div>
              <span className="summary-avg">
                {analytics.averages.fatPerDay}g/day avg
              </span>
            </div>
          </div>

          {/* Target Comparison */}
          <div className="target-comparison">
            <h3>Target Comparison (Daily Average)</h3>
            <div className="target-bars">
              <div className="target-bar-item">
                <span className="target-label">Calories</span>
                <div className="target-bar-container">
                  <div
                    className="target-bar-fill"
                    style={{
                      width: `${Math.min(analytics.targetComparison.caloriesPercent, 100)}%`,
                      backgroundColor:
                        analytics.targetComparison.caloriesPercent > 110
                          ? '#F44336'
                          : '#4CAF50',
                    }}
                  />
                </div>
                <span className="target-percent">
                  {analytics.targetComparison.caloriesPercent}%
                </span>
              </div>

              <div className="target-bar-item">
                <span className="target-label">Protein</span>
                <div className="target-bar-container">
                  <div
                    className="target-bar-fill"
                    style={{
                      width: `${Math.min(analytics.targetComparison.proteinPercent, 100)}%`,
                      backgroundColor: '#4CAF50',
                    }}
                  />
                </div>
                <span className="target-percent">
                  {analytics.targetComparison.proteinPercent}%
                </span>
              </div>

              <div className="target-bar-item">
                <span className="target-label">Carbs</span>
                <div className="target-bar-container">
                  <div
                    className="target-bar-fill"
                    style={{
                      width: `${Math.min(analytics.targetComparison.carbsPercent, 100)}%`,
                      backgroundColor:
                        analytics.targetComparison.carbsPercent > 110
                          ? '#FF9800'
                          : '#2196F3',
                    }}
                  />
                </div>
                <span className="target-percent">
                  {analytics.targetComparison.carbsPercent}%
                </span>
              </div>

              <div className="target-bar-item">
                <span className="target-label">Fat</span>
                <div className="target-bar-container">
                  <div
                    className="target-bar-fill"
                    style={{
                      width: `${Math.min(analytics.targetComparison.fatPercent, 100)}%`,
                      backgroundColor:
                        analytics.targetComparison.fatPercent > 110
                          ? '#F44336'
                          : '#FF9800',
                    }}
                  />
                </div>
                <span className="target-percent">
                  {analytics.targetComparison.fatPercent}%
                </span>
              </div>
            </div>
          </div>

          {/* Trends */}
          <TrendSummary trends={analytics.trends} />

          {/* Charts */}
          <div className="charts-grid">
            <MacroChart
              actual={{
                protein: analytics.averages.proteinPerDay,
                carbs: analytics.averages.carbsPerDay,
                fat: analytics.averages.fatPerDay,
              }}
              targets={analytics.targets}
              variant="bar"
            />

            <MacroChart
              actual={{
                protein: analytics.totals.protein,
                carbs: analytics.totals.carbs,
                fat: analytics.totals.fat,
              }}
              variant="pie"
            />
          </div>

          {analytics.dailySummaries.length > 0 && (
            <>
              <TrendChart
                data={analytics.dailySummaries}
                targets={analytics.targets}
                showMetrics={['calories']}
              />

              <MicrobiomeChart data={analytics.dailySummaries} />
            </>
          )}

          {analytics.dailySummaries.length === 0 && (
            <div className="no-data-message">
              <p>No meal data available for this period.</p>
              <p>Start logging your meals to see analytics!</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'activities' && (
        <div className="activities-content">
          <ActivityLog
            activities={activities}
            onActivityAdded={handleActivityAdded}
            onActivityDeleted={handleActivityDeleted}
          />
        </div>
      )}

      {activeTab === 'export' && (
        <div className="export-content">
          <DataExport />
        </div>
      )}
    </div>
  );
};

export default Analytics;
