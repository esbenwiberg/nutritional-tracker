import React from 'react';
import type { AnalyzeImageResponse, FoodItem } from '../../types';
import './NutritionDisplay.css';

export interface NutritionDisplayProps {
  data: AnalyzeImageResponse | null;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

/**
 * Displays nutrition analysis results with visual indicators
 */
export const NutritionDisplay: React.FC<NutritionDisplayProps> = ({
  data,
  isLoading = false,
  error = null,
  onRetry,
}) => {
  if (isLoading) {
    return (
      <div className="nutrition-display loading" data-testid="nutrition-loading">
        <div className="loading-spinner" />
        <p className="loading-text">Analyzing your food...</p>
        <p className="loading-subtext">This may take a few seconds</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="nutrition-display error" data-testid="nutrition-error">
        <div className="error-icon">⚠️</div>
        <p className="error-text">{error}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="retry-button"
            data-testid="nutrition-retry-button"
          >
            Try Again
          </button>
        )}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="nutrition-display empty" data-testid="nutrition-empty">
        <div className="empty-icon">📷</div>
        <p className="empty-text">Take a photo of your food to see nutrition info</p>
      </div>
    );
  }

  return (
    <div className="nutrition-display" data-testid="nutrition-display">
      {/* Overall Summary */}
      <div className="nutrition-summary" data-testid="nutrition-summary">
        <h2 className="summary-title">Nutrition Summary</h2>
        
        {/* Totals */}
        <div className="totals-grid">
          <MacroCard
            label="Calories"
            value={data.totals.calories}
            unit="kcal"
            color="#ff6b6b"
          />
          <MacroCard
            label="Protein"
            value={data.totals.protein}
            unit="g"
            color="#4ecdc4"
          />
          <MacroCard
            label="Carbs"
            value={data.totals.carbs}
            unit="g"
            color="#ffe66d"
          />
          <MacroCard
            label="Fat"
            value={data.totals.fat}
            unit="g"
            color="#95e1d3"
          />
        </div>

        {/* Microbiome Score */}
        <div className="microbiome-section">
          <h3 className="section-title">Microbiome Health Score</h3>
          <MicrobiomeScore score={data.overallMicrobiomeScore} />
        </div>
      </div>

      {/* Food Items */}
      <div className="food-items" data-testid="food-items">
        <h3 className="section-title">Food Items ({data.foods.length})</h3>
        {data.foods.map((food, index) => (
          <FoodItemCard key={`${food.name}-${index}`} food={food} />
        ))}
      </div>
    </div>
  );
};

/**
 * Macro nutrient card component
 */
interface MacroCardProps {
  label: string;
  value: number;
  unit: string;
  color: string;
}

const MacroCard: React.FC<MacroCardProps> = ({ label, value, unit, color }) => (
  <div className="macro-card" style={{ borderColor: color }} data-testid={`macro-${label.toLowerCase()}`}>
    <span className="macro-value" style={{ color }}>
      {formatNumber(value)}
    </span>
    <span className="macro-unit">{unit}</span>
    <span className="macro-label">{label}</span>
  </div>
);

/**
 * Microbiome score visualization
 */
interface MicrobiomeScoreProps {
  score: number;
}

const MicrobiomeScore: React.FC<MicrobiomeScoreProps> = ({ score }) => {
  const percentage = (score / 10) * 100;
  const scoreColor = getScoreColor(score);
  const scoreLabel = getScoreLabel(score);

  return (
    <div className="microbiome-score" data-testid="microbiome-score">
      <div className="score-bar-container">
        <div
          className="score-bar"
          style={{ width: `${percentage}%`, backgroundColor: scoreColor }}
          data-testid="microbiome-score-bar"
        />
      </div>
      <div className="score-info">
        <span className="score-value" style={{ color: scoreColor }}>
          {score.toFixed(1)}/10
        </span>
        <span className="score-label">{scoreLabel}</span>
      </div>
    </div>
  );
};

/**
 * Individual food item card
 */
interface FoodItemCardProps {
  food: FoodItem;
}

const FoodItemCard: React.FC<FoodItemCardProps> = ({ food }) => {
  const microEntries = Object.entries(food.micros);

  return (
    <div className="food-item-card" data-testid="food-item-card">
      <div className="food-header">
        <h4 className="food-name">{food.name}</h4>
        <span className="food-portion">{food.portion}</span>
      </div>

      {/* Macros */}
      <div className="food-macros">
        <MacroBar label="Calories" value={food.macros.calories} max={500} unit="kcal" color="#ff6b6b" />
        <MacroBar label="Protein" value={food.macros.protein} max={50} unit="g" color="#4ecdc4" />
        <MacroBar label="Carbs" value={food.macros.carbs} max={100} unit="g" color="#ffe66d" />
        <MacroBar label="Fat" value={food.macros.fat} max={50} unit="g" color="#95e1d3" />
      </div>

      {/* Micros */}
      {microEntries.length > 0 && (
        <div className="food-micros">
          <h5 className="micros-title">Micronutrients</h5>
          <div className="micros-grid">
            {microEntries.map(([name, value]) => (
              <div key={name} className="micro-item">
                <span className="micro-name">{formatMicroName(name)}</span>
                <span className="micro-value">{formatMicroValue(name, value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Microbiome Score */}
      <div className="food-microbiome">
        <span className="microbiome-label">Microbiome Score:</span>
        <span
          className="microbiome-value"
          style={{ color: getScoreColor(food.microbiomeScore) }}
        >
          {food.microbiomeScore.toFixed(1)}/10
        </span>
      </div>
    </div>
  );
};

/**
 * Macro progress bar component
 */
interface MacroBarProps {
  label: string;
  value: number;
  max: number;
  unit: string;
  color: string;
}

const MacroBar: React.FC<MacroBarProps> = ({ label, value, max, unit, color }) => {
  const percentage = Math.min((value / max) * 100, 100);

  return (
    <div className="macro-bar-container">
      <div className="macro-bar-header">
        <span className="macro-bar-label">{label}</span>
        <span className="macro-bar-value">
          {formatNumber(value)} {unit}
        </span>
      </div>
      <div className="macro-bar-track">
        <div
          className="macro-bar-fill"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};

// Helper functions

function formatNumber(value: number): string {
  return value % 1 === 0 ? value.toString() : value.toFixed(1);
}

function getScoreColor(score: number): string {
  if (score >= 8) return '#4caf50'; // Green - Excellent
  if (score >= 6) return '#8bc34a'; // Light green - Good
  if (score >= 4) return '#ffc107'; // Yellow - Moderate
  if (score >= 2) return '#ff9800'; // Orange - Poor
  return '#f44336'; // Red - Very poor
}

function getScoreLabel(score: number): string {
  if (score >= 8) return 'Excellent for gut health';
  if (score >= 6) return 'Good for gut health';
  if (score >= 4) return 'Moderate impact';
  if (score >= 2) return 'Limited benefit';
  return 'Consider healthier options';
}

function formatMicroName(name: string): string {
  // Convert camelCase to Title Case with spaces
  return name
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

function formatMicroValue(name: string, value: number): string {
  // Determine unit based on nutrient name
  const mgNutrients = ['vitaminc', 'iron', 'calcium', 'potassium', 'sodium', 'magnesium', 'zinc'];
  const mcgNutrients = ['vitamina', 'vitamind', 'vitamine', 'vitamink', 'vitaminb12', 'folate'];
  
  const lowerName = name.toLowerCase();
  
  if (mgNutrients.some(n => lowerName.includes(n))) {
    return `${formatNumber(value)} mg`;
  }
  if (mcgNutrients.some(n => lowerName.includes(n))) {
    return `${formatNumber(value)} mcg`;
  }
  if (lowerName.includes('fiber')) {
    return `${formatNumber(value)} g`;
  }
  
  return formatNumber(value).toString();
}

export default NutritionDisplay;
