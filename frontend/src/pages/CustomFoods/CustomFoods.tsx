import { useState, useEffect } from 'react';
import type { CustomFood, CreateCustomFoodRequest } from '../../types';
import { getCustomFoods, createCustomFood, updateCustomFood, deleteCustomFood } from '../../services/api';
import { CustomFoodForm } from '../../components/CustomFoodForm';
import './CustomFoods.css';

export function CustomFoods() {
  const [foods, setFoods] = useState<CustomFood[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingFood, setEditingFood] = useState<CustomFood | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadFoods();
  }, []);

  const loadFoods = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getCustomFoods();
      setFoods(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load custom foods');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddNew = () => {
    setEditingFood(undefined);
    setShowForm(true);
  };

  const handleEdit = (food: CustomFood) => {
    setEditingFood(food);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this custom food?')) {
      return;
    }

    try {
      await deleteCustomFood(id);
      setFoods(foods.filter(f => f._id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete custom food');
    }
  };

  const handleSubmit = async (data: CreateCustomFoodRequest) => {
    setIsSubmitting(true);
    try {
      if (editingFood) {
        const updated = await updateCustomFood(editingFood._id, data);
        setFoods(foods.map(f => f._id === editingFood._id ? updated : f));
      } else {
        const created = await createCustomFood(data);
        setFoods([...foods, created]);
      }
      setShowForm(false);
      setEditingFood(undefined);
    } catch (err) {
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingFood(undefined);
  };

  if (showForm) {
    return (
      <div className="custom-foods-page">
        <CustomFoodForm
          food={editingFood}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          isLoading={isSubmitting}
        />
      </div>
    );
  }

  return (
    <div className="custom-foods-page">
      <header className="page-header">
        <h1>Custom Foods</h1>
        <button className="btn-add" onClick={handleAddNew}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Food
        </button>
      </header>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={loadFoods}>Retry</button>
        </div>
      )}

      {isLoading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading custom foods...</p>
        </div>
      ) : foods.length === 0 ? (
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
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
            <path d="M2 12l10 5 10-5" />
          </svg>
          <h2>No Custom Foods Yet</h2>
          <p>Add your own foods with custom nutrition information.</p>
          <button className="btn-primary" onClick={handleAddNew}>
            Add Your First Food
          </button>
        </div>
      ) : (
        <div className="foods-list">
          {foods.map(food => (
            <div key={food._id} className="food-card">
              <div className="food-info">
                <h3 className="food-name">{food.name}</h3>
                <span className="food-portion">{food.defaultPortion}</span>
              </div>
              <div className="food-macros">
                <span className="macro">{food.macros.calories} cal</span>
                <span className="macro">{food.macros.protein}g P</span>
                <span className="macro">{food.macros.carbs}g C</span>
                <span className="macro">{food.macros.fat}g F</span>
              </div>
              <div className="food-actions">
                <button
                  className="btn-edit"
                  onClick={() => handleEdit(food)}
                  aria-label="Edit"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </button>
                <button
                  className="btn-delete"
                  onClick={() => handleDelete(food._id)}
                  aria-label="Delete"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default CustomFoods;
