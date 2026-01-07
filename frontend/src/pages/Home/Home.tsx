import { useState, useCallback, useEffect } from 'react';
import { Camera } from '../../components/Camera';
import { NutritionDisplay } from '../../components/NutritionDisplay';
import { Skeleton } from '../../components/Skeleton';
import { analyzeImage, saveMeal, getTodaysMeals, ApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import type { AnalyzeImageResponse, Meal, SaveMealRequest } from '../../types';
import './Home.css';

type AppState = 'camera' | 'analyzing' | 'results' | 'saving';

export function Home() {
  const { user, signOut } = useAuth();
  const { showSuccess, showError } = useToast();
  const [appState, setAppState] = useState<AppState>('camera');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [nutritionData, setNutritionData] = useState<AnalyzeImageResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [todaysMeals, setTodaysMeals] = useState<Meal[]>([]);
  const [loadingMeals, setLoadingMeals] = useState(true);

  // Load today's meals on mount
  useEffect(() => {
    async function loadTodaysMeals() {
      try {
        const meals = await getTodaysMeals();
        setTodaysMeals(meals);
      } catch (err) {
        console.error('Failed to load today\'s meals:', err);
        showError('Failed to load today\'s meals');
      } finally {
        setLoadingMeals(false);
      }
    }
    loadTodaysMeals();
  }, [showError]);

  // Calculate today's totals
  const todaysTotals = todaysMeals.reduce(
    (acc, meal) => ({
      calories: acc.calories + meal.totals.calories,
      protein: acc.protein + meal.totals.protein,
      carbs: acc.carbs + meal.totals.carbs,
      fat: acc.fat + meal.totals.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  /**
   * Handles photo capture from the camera
   */
  const handleCapture = useCallback(async (imageBase64: string) => {
    setCapturedImage(imageBase64);
    setAppState('analyzing');
    setError(null);
    setSaveSuccess(false);

    try {
      const result = await analyzeImage(imageBase64);
      setNutritionData(result);
      setAppState('results');
    } catch (err) {
      let errorMessage = 'Failed to analyze image. Please try again.';

      if (err instanceof ApiError) {
        errorMessage = err.message;
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }

      setError(errorMessage);
      showError(errorMessage);
      setAppState('results');
    }
  }, [showError]);

  /**
   * Handles camera errors
   */
  const handleCameraError = useCallback((errorMessage: string) => {
    setError(errorMessage);
    showError(errorMessage);
  }, [showError]);

  /**
   * Resets to camera view for a new capture
   */
  const handleNewCapture = useCallback(() => {
    setCapturedImage(null);
    setNutritionData(null);
    setError(null);
    setSaveSuccess(false);
    setAppState('camera');
  }, []);

  /**
   * Retries analysis with the same image
   */
  const handleRetry = useCallback(async () => {
    if (!capturedImage) {
      handleNewCapture();
      return;
    }

    setAppState('analyzing');
    setError(null);

    try {
      const result = await analyzeImage(capturedImage);
      setNutritionData(result);
      setAppState('results');
    } catch (err) {
      let errorMessage = 'Failed to analyze image. Please try again.';

      if (err instanceof ApiError) {
        errorMessage = err.message;
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }

      setError(errorMessage);
      showError(errorMessage);
      setAppState('results');
    }
  }, [capturedImage, handleNewCapture, showError]);

  /**
   * Saves the analyzed meal to the database
   */
  const handleSaveMeal = useCallback(async () => {
    if (!nutritionData) return;

    setAppState('saving');
    setError(null);

    try {
      const mealRequest: SaveMealRequest = {
        foods: nutritionData.foods,
        totals: nutritionData.totals,
        overallMicrobiomeScore: nutritionData.overallMicrobiomeScore,
      };

      const savedMeal = await saveMeal(mealRequest);
      
      // Add to today's meals
      setTodaysMeals(prev => [savedMeal, ...prev]);
      setSaveSuccess(true);
      setAppState('results');
      showSuccess('Meal saved successfully!');
    } catch (err) {
      let errorMessage = 'Failed to save meal. Please try again.';

      if (err instanceof ApiError) {
        errorMessage = err.message;
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }

      setError(errorMessage);
      showError(errorMessage);
      setAppState('results');
    }
  }, [nutritionData, showSuccess, showError]);

  /**
   * Handle sign out
   */
  const handleSignOut = useCallback(async () => {
    try {
      await signOut();
      showSuccess('Signed out successfully');
    } catch (err) {
      console.error('Sign out error:', err);
      showError('Failed to sign out');
    }
  }, [signOut, showSuccess, showError]);

  return (
    <div className="home">
      <header className="home-header">
        <div className="header-content">
          <h1>🥗 Nutrition Tracker</h1>
          <p className="home-subtitle">AI-powered food analysis</p>
        </div>
        <div className="header-user">
          <span className="user-email">{user?.email}</span>
          <button onClick={handleSignOut} className="sign-out-button">
            Sign Out
          </button>
        </div>
      </header>

      {/* Today's Summary */}
      <section className="todays-summary">
        <h2>Today's Summary</h2>
        {loadingMeals ? (
          <div className="summary-stats">
            <Skeleton variant="rectangle" width={80} height={60} />
            <Skeleton variant="rectangle" width={80} height={60} />
            <Skeleton variant="rectangle" width={80} height={60} />
            <Skeleton variant="rectangle" width={80} height={60} />
            <Skeleton variant="rectangle" width={80} height={60} />
          </div>
        ) : (
          <div className="summary-stats">
            <div className="stat">
              <span className="stat-value">{Math.round(todaysTotals.calories)}</span>
              <span className="stat-label">Calories</span>
            </div>
            <div className="stat">
              <span className="stat-value">{Math.round(todaysTotals.protein)}g</span>
              <span className="stat-label">Protein</span>
            </div>
            <div className="stat">
              <span className="stat-value">{Math.round(todaysTotals.carbs)}g</span>
              <span className="stat-label">Carbs</span>
            </div>
            <div className="stat">
              <span className="stat-value">{Math.round(todaysTotals.fat)}g</span>
              <span className="stat-label">Fat</span>
            </div>
            <div className="stat">
              <span className="stat-value">{todaysMeals.length}</span>
              <span className="stat-label">Meals</span>
            </div>
          </div>
        )}
      </section>

      <main className="home-main">
        {/* Camera View */}
        {appState === 'camera' && (
          <section className="camera-section" data-testid="camera-section">
            <Camera
              onCapture={handleCapture}
              onError={handleCameraError}
              disabled={false}
            />
            {error && (
              <div className="camera-error-message" data-testid="camera-error-message">
                {error}
              </div>
            )}
            <p className="camera-hint">
              Position your food in the frame and tap the capture button
            </p>
          </section>
        )}

        {/* Analyzing View */}
        {appState === 'analyzing' && (
          <section className="analyzing-section" data-testid="analyzing-section">
            {capturedImage && (
              <div className="captured-image-preview">
                <img
                  src={capturedImage}
                  alt="Captured food"
                  className="preview-image"
                  data-testid="preview-image"
                />
              </div>
            )}
            <NutritionDisplay data={null} isLoading={true} />
          </section>
        )}

        {/* Saving View */}
        {appState === 'saving' && (
          <section className="saving-section" data-testid="saving-section">
            <div className="saving-indicator">
              <div className="saving-spinner" />
              <p>Saving meal...</p>
            </div>
          </section>
        )}

        {/* Results View */}
        {appState === 'results' && (
          <section className="results-section" data-testid="results-section">
            {saveSuccess && (
              <div className="save-success-message" data-testid="save-success">
                ✅ Meal saved successfully!
              </div>
            )}
            {capturedImage && !error && (
              <div className="captured-image-preview small">
                <img
                  src={capturedImage}
                  alt="Analyzed food"
                  className="preview-image"
                  data-testid="result-image"
                />
              </div>
            )}
            <NutritionDisplay
              data={nutritionData}
              error={error}
              onRetry={handleRetry}
            />
            <div className="results-actions">
              {nutritionData && !saveSuccess && (
                <button
                  onClick={handleSaveMeal}
                  className="save-meal-button"
                  data-testid="save-meal-button"
                >
                  💾 Save Meal
                </button>
              )}
              <button
                onClick={handleNewCapture}
                className="new-capture-button"
                data-testid="new-capture-button"
              >
                📷 Take Another Photo
              </button>
            </div>
          </section>
        )}
      </main>

      <footer className="home-footer">
        <p>
          Backend:{' '}
          <code>{import.meta.env.VITE_API_URL || 'http://localhost:7071/api'}</code>
        </p>
      </footer>
    </div>
  );
}

export default Home;
