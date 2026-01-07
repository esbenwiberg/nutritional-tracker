import React from 'react';
import type { DailySummary, MacroTotals } from '../../types';
import './Analytics.css';

interface DailySummaryCardProps {
  summary: DailySummary;
  targets?: MacroTotals;
}

interface ProgressBarProps {
  value: number;
  max: number;
  color: string;
  label: string;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ value, max, color, label }) => {
  const percentage = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  const isOver = value > max;

  return (
    <div className="progress-item">
      <div className="progress-header">
        <span className="progress-label">{label}</span>
        <span className={`progress-value ${isOver ? 'over-target' : ''}`}>
          {value} / {max}
        </span>
      </div>
      <div className="progress-bar-container">
        <div
          className="progress-bar-fill"
          style={{
            width: `${percentage}%`,
            backgroundColor: isOver ? '#F44336' : color,
          }}
        />
      </div>
    </div>
  );
};

export const DailySummaryCard: React.FC<DailySummaryCardProps> = ({
  summary,
  targets,
}) => {
  const defaultTargets: MacroTotals = targets || {
    calories: 2000,
    protein: 50,
    carbs: 250,
    fat: 65,
  };

  const formattedDate = new Date(summary.date).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="daily-summary-card">
      <div className="summary-header">
        <h4 className="summary-date">{formattedDate}</h4>
        <span className="meal-count">{summary.mealCount} meals</span>
      </div>

      <div className="summary-progress">
        <ProgressBar
          value={summary.totalCalories}
          max={defaultTargets.calories}
          color="#FF5722"
          label="Calories"
        />
        <ProgressBar
          value={summary.totalProtein}
          max={defaultTargets.protein}
          color="#4CAF50"
          label="Protein (g)"
        />
        <ProgressBar
          value={summary.totalCarbs}
          max={defaultTargets.carbs}
          color="#2196F3"
          label="Carbs (g)"
        />
        <ProgressBar
          value={summary.totalFat}
          max={defaultTargets.fat}
          color="#FF9800"
          label="Fat (g)"
        />
      </div>

      {summary.averageMicrobiomeScore > 0 && (
        <div className="microbiome-badge">
          <span className="microbiome-icon">🦠</span>
          <span className="microbiome-text">
            Microbiome: {summary.averageMicrobiomeScore.toFixed(1)}
          </span>
        </div>
      )}
    </div>
  );
};

export default DailySummaryCard;
