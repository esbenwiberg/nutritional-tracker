import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Meal, FoodItem } from '../../types';
import { getMeal, updateMeal, deleteMeal } from '../../services/api';
import './MealDetail.css';

export function MealDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [meal, setMeal] = useState<Meal | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  // Edit state
  const [editedFoods, setEditedFoods] = useState<FoodItem[]>([]);

  useEffect(() => {
    if (id) {
      loadMeal();
    }
  }, [id]);

  const loadMeal = async () => {
    if (!id) return;
    
    try {
      setIsLoading(true);
      setError(null);
      const data = await getMeal(id);
      setMeal(data);
      setEditedFoods(data.foods as FoodItem[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load meal');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    if (meal) {
      setEditedFoods(meal.foods as FoodItem[]);
    }
    setIsEditing(false);
  };

  const handleFoodChange = (index: number, field: keyof FoodItem, value: string | number) => {
    const updated = [...editedFoods];
    if (field === 'macros') {
      // This shouldn't happen with current implementation
      return;
    }
    updated[index] = { ...updated[index], [field]: value };
    setEditedFoods(updated);
  };

  const handleMacroChange = (index: number, macro: keyof FoodItem['macros'], value: number) => {
    const updated = [...editedFoods];
    updated[index] = {
      ...updated[index],
      macros: { ...updated[index].macros, [macro]: value },
    };
    setEditedFoods(updated);
  };

  const handleRemoveFood = (index: number) => {
    if (editedFoods.length <= 1) {
      setError('Meal must have at least one food item');
      return;
    }
    const updated = editedFoods.filter((_, i) => i !== index);
    setEditedFoods(updated);
  };

  const handleSave = async () => {
    if (!id || !meal) return;

    setIsSaving(true);
    setError(null);

    try {
      // Calculate new totals
      const totals = editedFoods.reduce(
        (acc, food) => ({
          calories: acc.calories + food.macros.calories,
          protein: acc.protein + food.macros.protein,
          carbs: acc.carbs + food.macros.carbs,
          fat: acc.fat + food.macros.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      );

      // Calculate average microbiome score
      const microbiomeScores = editedFoods
        .map(f => f.microbiomeScore)
        .filter((s): s is number => s !== undefined);
      const overallMicrobiomeScore = microbiomeScores.length > 0
        ? Math.round(microbiomeScores.reduce((a, b) => a + b, 0) / microbiomeScores.length)
        : meal.overallMicrobiomeScore;

      const updated = await updateMeal(id, {
        foods: editedFoods,
        totals,
        overallMicrobiomeScore,
      });

      setMeal(updated);
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update meal');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;

    if (!window.confirm('Are you sure you want to delete this meal? This action cannot be undone.')) {
      return;
    }

    setIsDeleting(true);
    setError(null);

    try {
      await deleteMeal(id);
      navigate('/history', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete meal');
      setIsDeleting(false);
    }
  };

  const formatDateTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString([], {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="meal-detail-page">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading meal...</p>
        </div>
      </div>
    );
  }

  if (!meal) {
    return (
      <div className="meal-detail-page">
        <div className="error-state">
          <h2>Meal Not Found</h2>
          <p>The meal you're looking for doesn't exist or has been deleted.</p>
          <button className="btn-primary" onClick={handleBack}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="meal-detail-page">
      <header className="page-header">
        <button className="btn-back" onClick={handleBack}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Back
        </button>
        <div className="header-actions">
          {!isEditing && (
            <>
              <button className="btn-edit" onClick={handleEdit}>
                Edit
              </button>
              <button
                className="btn-delete"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </>
          )}
        </div>
      </header>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <div className="meal-info">
        <h1>Meal Details</h1>
        <p className="meal-timestamp">{formatDateTime(meal.timestamp)}</p>
      </div>

      <section className="meal-totals">
        <h2>Totals</h2>
        <div className="totals-grid">
          <div className="total-item">
            <span className="total-value">{meal.totals.calories}</span>
            <span className="total-label">Calories</span>
          </div>
          <div className="total-item">
            <span className="total-value">{meal.totals.protein}g</span>
            <span className="total-label">Protein</span>
          </div>
          <div className="total-item">
            <span className="total-value">{meal.totals.carbs}g</span>
            <span className="total-label">Carbs</span>
          </div>
          <div className="total-item">
            <span className="total-value">{meal.totals.fat}g</span>
            <span className="total-label">Fat</span>
          </div>
          {meal.overallMicrobiomeScore !== undefined && (
            <div className="total-item microbiome">
              <span className="total-value">{meal.overallMicrobiomeScore}</span>
              <span className="total-label">Microbiome</span>
            </div>
          )}
        </div>
      </section>

      <section className="meal-foods">
        <h2>Foods</h2>
        {isEditing ? (
          <div className="foods-edit-list">
            {editedFoods.map((food, index) => (
              <div key={index} className="food-edit-card">
                <div className="food-edit-header">
                  <input
                    type="text"
                    value={food.name}
                    onChange={(e) => handleFoodChange(index, 'name', e.target.value)}
                    placeholder="Food name"
                    className="food-name-input"
                  />
                  <button
                    className="btn-remove"
                    onClick={() => handleRemoveFood(index)}
                    disabled={editedFoods.length <= 1}
                  >
                    ×
                  </button>
                </div>
                <input
                  type="text"
                  value={food.portion}
                  onChange={(e) => handleFoodChange(index, 'portion', e.target.value)}
                  placeholder="Portion"
                  className="food-portion-input"
                />
                <div className="food-macros-edit">
                  <div className="macro-input-group">
                    <label>Cal</label>
                    <input
                      type="number"
                      value={food.macros.calories}
                      onChange={(e) => handleMacroChange(index, 'calories', parseInt(e.target.value) || 0)}
                      min="0"
                    />
                  </div>
                  <div className="macro-input-group">
                    <label>P</label>
                    <input
                      type="number"
                      value={food.macros.protein}
                      onChange={(e) => handleMacroChange(index, 'protein', parseFloat(e.target.value) || 0)}
                      min="0"
                      step="0.1"
                    />
                  </div>
                  <div className="macro-input-group">
                    <label>C</label>
                    <input
                      type="number"
                      value={food.macros.carbs}
                      onChange={(e) => handleMacroChange(index, 'carbs', parseFloat(e.target.value) || 0)}
                      min="0"
                      step="0.1"
                    />
                  </div>
                  <div className="macro-input-group">
                    <label>F</label>
                    <input
                      type="number"
                      value={food.macros.fat}
                      onChange={(e) => handleMacroChange(index, 'fat', parseFloat(e.target.value) || 0)}
                      min="0"
                      step="0.1"
                    />
                  </div>
                </div>
              </div>
            ))}
            <div className="edit-actions">
              <button
                className="btn-secondary"
                onClick={handleCancelEdit}
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                className="btn-primary"
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        ) : (
          <div className="foods-list">
            {meal.foods.map((food, index) => (
              <div key={index} className="food-card">
                <div className="food-main">
                  <span className="food-name">{food.name}</span>
                  <span className="food-portion">{food.portion}</span>
                </div>
                <div className="food-macros">
                  <span>{food.macros.calories} cal</span>
                  <span>{food.macros.protein}g P</span>
                  <span>{food.macros.carbs}g C</span>
                  <span>{food.macros.fat}g F</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default MealDetail;
