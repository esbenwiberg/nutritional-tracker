import { useState, useEffect } from 'react';
import type { CustomFood, CreateCustomFoodRequest, Macros } from '../../types';
import './CustomFoodForm.css';

interface CustomFoodFormProps {
  food?: CustomFood;
  onSubmit: (data: CreateCustomFoodRequest) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function CustomFoodForm({ food, onSubmit, onCancel, isLoading = false }: CustomFoodFormProps) {
  const [name, setName] = useState('');
  const [defaultPortion, setDefaultPortion] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [microbiomeScore, setMicrobiomeScore] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (food) {
      setName(food.name);
      setDefaultPortion(food.defaultPortion);
      setCalories(food.macros.calories.toString());
      setProtein(food.macros.protein.toString());
      setCarbs(food.macros.carbs.toString());
      setFat(food.macros.fat.toString());
      setMicrobiomeScore(food.microbiomeScore?.toString() || '');
    }
  }, [food]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    if (!defaultPortion.trim()) {
      setError('Default portion is required');
      return;
    }

    const caloriesNum = parseFloat(calories);
    const proteinNum = parseFloat(protein);
    const carbsNum = parseFloat(carbs);
    const fatNum = parseFloat(fat);

    if (isNaN(caloriesNum) || caloriesNum < 0) {
      setError('Calories must be a valid non-negative number');
      return;
    }
    if (isNaN(proteinNum) || proteinNum < 0) {
      setError('Protein must be a valid non-negative number');
      return;
    }
    if (isNaN(carbsNum) || carbsNum < 0) {
      setError('Carbs must be a valid non-negative number');
      return;
    }
    if (isNaN(fatNum) || fatNum < 0) {
      setError('Fat must be a valid non-negative number');
      return;
    }

    const macros: Macros = {
      calories: caloriesNum,
      protein: proteinNum,
      carbs: carbsNum,
      fat: fatNum,
    };

    const data: CreateCustomFoodRequest = {
      name: name.trim(),
      defaultPortion: defaultPortion.trim(),
      macros,
    };

    if (microbiomeScore.trim()) {
      const score = parseFloat(microbiomeScore);
      if (!isNaN(score) && score >= 0 && score <= 10) {
        data.microbiomeScore = score;
      }
    }

    try {
      await onSubmit(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save custom food');
    }
  };

  return (
    <form className="custom-food-form" onSubmit={handleSubmit}>
      <h2 className="form-title">{food ? 'Edit Custom Food' : 'Add Custom Food'}</h2>

      {error && <div className="form-error">{error}</div>}

      <div className="form-group">
        <label htmlFor="name">Name *</label>
        <input
          type="text"
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Homemade Granola"
          disabled={isLoading}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="defaultPortion">Default Portion *</label>
        <input
          type="text"
          id="defaultPortion"
          value={defaultPortion}
          onChange={(e) => setDefaultPortion(e.target.value)}
          placeholder="e.g., 100g, 1 cup, 1 serving"
          disabled={isLoading}
          required
        />
      </div>

      <div className="form-section">
        <h3>Macronutrients (per portion)</h3>
        
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="calories">Calories *</label>
            <input
              type="number"
              id="calories"
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
              placeholder="0"
              min="0"
              step="1"
              disabled={isLoading}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="protein">Protein (g) *</label>
            <input
              type="number"
              id="protein"
              value={protein}
              onChange={(e) => setProtein(e.target.value)}
              placeholder="0"
              min="0"
              step="0.1"
              disabled={isLoading}
              required
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="carbs">Carbs (g) *</label>
            <input
              type="number"
              id="carbs"
              value={carbs}
              onChange={(e) => setCarbs(e.target.value)}
              placeholder="0"
              min="0"
              step="0.1"
              disabled={isLoading}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="fat">Fat (g) *</label>
            <input
              type="number"
              id="fat"
              value={fat}
              onChange={(e) => setFat(e.target.value)}
              placeholder="0"
              min="0"
              step="0.1"
              disabled={isLoading}
              required
            />
          </div>
        </div>
      </div>

      <div className="form-section">
        <h3>Optional</h3>
        
        <div className="form-group">
          <label htmlFor="microbiomeScore">Microbiome Score (0-10)</label>
          <input
            type="number"
            id="microbiomeScore"
            value={microbiomeScore}
            onChange={(e) => setMicrobiomeScore(e.target.value)}
            placeholder="Optional"
            min="0"
            max="10"
            step="0.1"
            disabled={isLoading}
          />
        </div>
      </div>

      <div className="form-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={onCancel}
          disabled={isLoading}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="btn-primary"
          disabled={isLoading}
        >
          {isLoading ? 'Saving...' : food ? 'Update' : 'Add Food'}
        </button>
      </div>
    </form>
  );
}

export default CustomFoodForm;
