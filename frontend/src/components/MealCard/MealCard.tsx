import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Meal } from '../../types';
import './MealCard.css';

interface MealCardProps {
  meal: Meal;
  onDelete?: (id: string) => void;
  showActions?: boolean;
}

export function MealCard({ meal, onDelete, showActions = true }: MealCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const navigate = useNavigate();

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const handleDelete = async () => {
    if (!onDelete || isDeleting) return;
    
    if (window.confirm('Are you sure you want to delete this meal?')) {
      setIsDeleting(true);
      try {
        await onDelete(meal._id);
      } catch (error) {
        console.error('Failed to delete meal:', error);
        setIsDeleting(false);
      }
    }
  };

  const handleViewDetail = () => {
    navigate(`/meals/${meal._id}`);
  };

  const foodNames = meal.foods.map(f => f.name).join(', ');

  return (
    <div className={`meal-card ${isExpanded ? 'expanded' : ''}`}>
      <div className="meal-card-header" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="meal-time-info">
          <span className="meal-time">{formatTime(meal.timestamp)}</span>
          <span className="meal-date">{formatDate(meal.timestamp)}</span>
        </div>
        <div className="meal-summary">
          <span className="meal-foods-preview">{foodNames}</span>
          <span className="meal-calories">{meal.totals.calories} cal</span>
        </div>
        <button className="expand-btn" aria-label={isExpanded ? 'Collapse' : 'Expand'}>
          <svg
            className={`expand-icon ${isExpanded ? 'rotated' : ''}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </div>

      {isExpanded && (
        <div className="meal-card-details">
          <div className="meal-macros">
            <div className="macro-item">
              <span className="macro-value">{meal.totals.protein}g</span>
              <span className="macro-label">Protein</span>
            </div>
            <div className="macro-item">
              <span className="macro-value">{meal.totals.carbs}g</span>
              <span className="macro-label">Carbs</span>
            </div>
            <div className="macro-item">
              <span className="macro-value">{meal.totals.fat}g</span>
              <span className="macro-label">Fat</span>
            </div>
            {meal.overallMicrobiomeScore !== undefined && (
              <div className="macro-item microbiome">
                <span className="macro-value">{meal.overallMicrobiomeScore}</span>
                <span className="macro-label">Microbiome</span>
              </div>
            )}
          </div>

          <div className="meal-foods-list">
            <h4>Foods</h4>
            <ul>
              {meal.foods.map((food, index) => (
                <li key={index} className="food-item">
                  <span className="food-name">{food.name}</span>
                  <span className="food-portion">{food.portion}</span>
                  <span className="food-calories">{food.macros.calories} cal</span>
                </li>
              ))}
            </ul>
          </div>

          {showActions && (
            <div className="meal-card-actions">
              <button
                className="btn-view"
                onClick={handleViewDetail}
              >
                View Details
              </button>
              {onDelete && (
                <button
                  className="btn-delete"
                  onClick={handleDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default MealCard;
