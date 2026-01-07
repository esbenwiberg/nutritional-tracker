import React from 'react';
import './Analytics.css';

interface TrendIndicatorProps {
  value: number; // Percentage change
  label: string;
  positiveIsGood?: boolean; // For some metrics, increase is bad (e.g., calories if trying to lose weight)
  size?: 'small' | 'medium' | 'large';
}

export const TrendIndicator: React.FC<TrendIndicatorProps> = ({
  value,
  label,
  positiveIsGood = true,
  size = 'medium',
}) => {
  const isPositive = value > 0;
  const isNeutral = value === 0;
  
  // Determine if the trend is "good" based on direction and context
  const isGood = isNeutral ? null : positiveIsGood ? isPositive : !isPositive;

  const getArrowIcon = () => {
    if (isNeutral) return '→';
    return isPositive ? '↑' : '↓';
  };

  const getColorClass = () => {
    if (isNeutral) return 'trend-neutral';
    if (isGood) return 'trend-good';
    return 'trend-bad';
  };

  return (
    <div className={`trend-indicator trend-${size}`}>
      <span className="trend-label">{label}</span>
      <div className={`trend-value ${getColorClass()}`}>
        <span className="trend-arrow">{getArrowIcon()}</span>
        <span className="trend-percent">{Math.abs(value)}%</span>
      </div>
      <span className="trend-description">
        {isNeutral
          ? 'No change'
          : `${Math.abs(value)}% ${isPositive ? 'increase' : 'decrease'}`}
      </span>
    </div>
  );
};

interface TrendSummaryProps {
  trends: {
    caloriesTrend: number;
    proteinTrend: number;
    carbsTrend: number;
    fatTrend: number;
  };
}

export const TrendSummary: React.FC<TrendSummaryProps> = ({ trends }) => {
  return (
    <div className="trend-summary">
      <h3 className="trend-summary-title">Trends vs Previous Period</h3>
      <div className="trend-grid">
        <TrendIndicator
          value={trends.caloriesTrend}
          label="Calories"
          positiveIsGood={false} // Usually want to maintain or reduce
        />
        <TrendIndicator
          value={trends.proteinTrend}
          label="Protein"
          positiveIsGood={true} // Usually want more protein
        />
        <TrendIndicator
          value={trends.carbsTrend}
          label="Carbs"
          positiveIsGood={false} // Usually want to maintain or reduce
        />
        <TrendIndicator
          value={trends.fatTrend}
          label="Fat"
          positiveIsGood={false} // Usually want to maintain or reduce
        />
      </div>
    </div>
  );
};

export default TrendIndicator;
