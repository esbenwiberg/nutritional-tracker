import type { Meal } from '../types';

/**
 * Convert meals to CSV format
 * @param meals - Array of meals to export
 * @returns CSV string
 */
export function exportToCSV(meals: Meal[]): string {
  if (meals.length === 0) {
    return 'No data to export';
  }

  // CSV headers
  const headers = [
    'Date',
    'Time',
    'Foods',
    'Calories',
    'Protein (g)',
    'Carbs (g)',
    'Fat (g)',
    'Microbiome Score',
  ];

  // Convert meals to CSV rows
  const rows = meals.map((meal) => {
    const date = new Date(meal.timestamp);
    const dateStr = date.toLocaleDateString();
    const timeStr = date.toLocaleTimeString();
    const foodNames = meal.foods.map((f) => f.name).join('; ');

    return [
      dateStr,
      timeStr,
      `"${foodNames}"`, // Quote to handle commas in food names
      meal.totals.calories,
      meal.totals.protein,
      meal.totals.carbs,
      meal.totals.fat,
      meal.overallMicrobiomeScore ?? 'N/A',
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

/**
 * Convert meals to JSON format for export
 * @param meals - Array of meals to export
 * @returns Formatted JSON string
 */
export function exportToJSON(meals: Meal[]): string {
  const exportData = {
    exportDate: new Date().toISOString(),
    totalMeals: meals.length,
    meals: meals.map((meal) => ({
      date: meal.timestamp,
      foods: meal.foods.map((food) => ({
        name: food.name,
        portion: food.portion,
        calories: food.macros.calories,
        protein: food.macros.protein,
        carbs: food.macros.carbs,
        fat: food.macros.fat,
        microbiomeScore: food.microbiomeScore,
      })),
      totals: {
        calories: meal.totals.calories,
        protein: meal.totals.protein,
        carbs: meal.totals.carbs,
        fat: meal.totals.fat,
      },
      overallMicrobiomeScore: meal.overallMicrobiomeScore,
    })),
    summary: calculateSummary(meals),
  };

  return JSON.stringify(exportData, null, 2);
}

/**
 * Calculate summary statistics for meals
 */
function calculateSummary(meals: Meal[]) {
  if (meals.length === 0) {
    return {
      totalCalories: 0,
      totalProtein: 0,
      totalCarbs: 0,
      totalFat: 0,
      averageCaloriesPerMeal: 0,
      averageMicrobiomeScore: 0,
    };
  }

  const totals = meals.reduce(
    (acc, meal) => ({
      calories: acc.calories + meal.totals.calories,
      protein: acc.protein + meal.totals.protein,
      carbs: acc.carbs + meal.totals.carbs,
      fat: acc.fat + meal.totals.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const microbiomeScores = meals
    .filter((m) => m.overallMicrobiomeScore !== undefined)
    .map((m) => m.overallMicrobiomeScore!);

  const avgMicrobiome =
    microbiomeScores.length > 0
      ? microbiomeScores.reduce((a, b) => a + b, 0) / microbiomeScores.length
      : 0;

  return {
    totalCalories: totals.calories,
    totalProtein: totals.protein,
    totalCarbs: totals.carbs,
    totalFat: totals.fat,
    averageCaloriesPerMeal: Math.round(totals.calories / meals.length),
    averageMicrobiomeScore: Math.round(avgMicrobiome * 10) / 10,
  };
}

/**
 * Trigger a file download in the browser
 * @param content - File content
 * @param filename - Name for the downloaded file
 * @param mimeType - MIME type of the file
 */
export function downloadFile(
  content: string,
  filename: string,
  mimeType: string = 'text/plain'
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();

  // Cleanup
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export meals as CSV and trigger download
 * @param meals - Array of meals to export
 * @param filename - Optional custom filename
 */
export function downloadMealsAsCSV(
  meals: Meal[],
  filename?: string
): void {
  const csv = exportToCSV(meals);
  const defaultFilename = `nutrition-data-${new Date().toISOString().split('T')[0]}.csv`;
  downloadFile(csv, filename || defaultFilename, 'text/csv');
}

/**
 * Export meals as JSON and trigger download
 * @param meals - Array of meals to export
 * @param filename - Optional custom filename
 */
export function downloadMealsAsJSON(
  meals: Meal[],
  filename?: string
): void {
  const json = exportToJSON(meals);
  const defaultFilename = `nutrition-data-${new Date().toISOString().split('T')[0]}.json`;
  downloadFile(json, filename || defaultFilename, 'application/json');
}
