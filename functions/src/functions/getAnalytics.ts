import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { authenticateRequest } from '../middleware/authMiddleware';
import { getDailySummaries, getUser } from '../services/database';
import { AnalyticsResponse, DailySummary, MacroTotals } from '../types';

/**
 * Validate ISO date string format
 */
function isValidISODate(dateString: string): boolean {
  const date = new Date(dateString);
  return !isNaN(date.getTime());
}

/**
 * Get date range based on period
 */
function getDateRange(period: 'day' | 'week' | 'month', referenceDate: Date): { startDate: string; endDate: string } {
  const endDate = new Date(referenceDate);
  endDate.setHours(23, 59, 59, 999);
  
  const startDate = new Date(referenceDate);
  startDate.setHours(0, 0, 0, 0);
  
  switch (period) {
    case 'day':
      // Single day - start and end are the same day
      break;
    case 'week':
      // Go back 6 days to get 7 days total
      startDate.setDate(startDate.getDate() - 6);
      break;
    case 'month':
      // Go back to start of month
      startDate.setDate(1);
      break;
  }
  
  return {
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
  };
}

/**
 * Get previous period date range for trend calculation
 */
function getPreviousPeriodRange(period: 'day' | 'week' | 'month', referenceDate: Date): { startDate: string; endDate: string } {
  const prevEndDate = new Date(referenceDate);
  prevEndDate.setHours(23, 59, 59, 999);
  
  const prevStartDate = new Date(referenceDate);
  prevStartDate.setHours(0, 0, 0, 0);
  
  switch (period) {
    case 'day':
      // Previous day
      prevEndDate.setDate(prevEndDate.getDate() - 1);
      prevStartDate.setDate(prevStartDate.getDate() - 1);
      break;
    case 'week':
      // Previous week (7 days before the current week start)
      prevEndDate.setDate(prevEndDate.getDate() - 7);
      prevStartDate.setDate(prevStartDate.getDate() - 13);
      break;
    case 'month':
      // Previous month
      prevEndDate.setMonth(prevEndDate.getMonth() - 1);
      prevEndDate.setDate(new Date(prevEndDate.getFullYear(), prevEndDate.getMonth() + 1, 0).getDate());
      prevStartDate.setMonth(prevStartDate.getMonth() - 1);
      prevStartDate.setDate(1);
      break;
  }
  
  return {
    startDate: prevStartDate.toISOString(),
    endDate: prevEndDate.toISOString(),
  };
}

/**
 * Calculate totals from daily summaries
 */
function calculateTotals(summaries: DailySummary[]): { calories: number; protein: number; carbs: number; fat: number; meals: number } {
  return summaries.reduce(
    (acc, summary) => ({
      calories: acc.calories + summary.totalCalories,
      protein: acc.protein + summary.totalProtein,
      carbs: acc.carbs + summary.totalCarbs,
      fat: acc.fat + summary.totalFat,
      meals: acc.meals + summary.mealCount,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, meals: 0 }
  );
}

/**
 * Calculate averages from daily summaries
 */
function calculateAverages(summaries: DailySummary[], totals: { calories: number; protein: number; carbs: number; fat: number }): {
  caloriesPerDay: number;
  proteinPerDay: number;
  carbsPerDay: number;
  fatPerDay: number;
  microbiomeScore: number;
} {
  const dayCount = summaries.length || 1;
  const validMicrobiomeScores = summaries.filter(s => s.averageMicrobiomeScore > 0);
  const avgMicrobiome = validMicrobiomeScores.length > 0
    ? validMicrobiomeScores.reduce((sum, s) => sum + s.averageMicrobiomeScore, 0) / validMicrobiomeScores.length
    : 0;
  
  return {
    caloriesPerDay: Math.round(totals.calories / dayCount),
    proteinPerDay: Math.round(totals.protein / dayCount),
    carbsPerDay: Math.round(totals.carbs / dayCount),
    fatPerDay: Math.round(totals.fat / dayCount),
    microbiomeScore: Math.round(avgMicrobiome * 10) / 10,
  };
}

/**
 * Calculate target comparison percentages
 */
function calculateTargetComparison(
  averages: { caloriesPerDay: number; proteinPerDay: number; carbsPerDay: number; fatPerDay: number },
  targets: MacroTotals
): { caloriesPercent: number; proteinPercent: number; carbsPercent: number; fatPercent: number } {
  return {
    caloriesPercent: targets.calories > 0 ? Math.round((averages.caloriesPerDay / targets.calories) * 100) : 0,
    proteinPercent: targets.protein > 0 ? Math.round((averages.proteinPerDay / targets.protein) * 100) : 0,
    carbsPercent: targets.carbs > 0 ? Math.round((averages.carbsPerDay / targets.carbs) * 100) : 0,
    fatPercent: targets.fat > 0 ? Math.round((averages.fatPerDay / targets.fat) * 100) : 0,
  };
}

/**
 * Calculate trends (percentage change from previous period)
 */
function calculateTrends(
  currentTotals: { calories: number; protein: number; carbs: number; fat: number },
  previousTotals: { calories: number; protein: number; carbs: number; fat: number }
): { caloriesTrend: number; proteinTrend: number; carbsTrend: number; fatTrend: number } {
  const calcTrend = (current: number, previous: number): number => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
  };
  
  return {
    caloriesTrend: calcTrend(currentTotals.calories, previousTotals.calories),
    proteinTrend: calcTrend(currentTotals.protein, previousTotals.protein),
    carbsTrend: calcTrend(currentTotals.carbs, previousTotals.carbs),
    fatTrend: calcTrend(currentTotals.fat, previousTotals.fat),
  };
}

/**
 * GET /api/analytics
 * Get analytics data for a specified period
 */
async function getAnalyticsHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing getAnalytics request');

  // Authenticate the request
  const authResult = await authenticateRequest(request);
  if (!authResult.success || !authResult.user) {
    return authResult.error!;
  }

  const userId = authResult.user.uid;

  // Parse query parameters
  const period = request.query.get('period') as 'day' | 'week' | 'month' | null;
  const dateParam = request.query.get('date');

  // Validate period parameter
  if (!period || !['day', 'week', 'month'].includes(period)) {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'period parameter is required and must be one of: day, week, month',
      },
    };
  }

  // Validate date parameter if provided
  let referenceDate = new Date();
  if (dateParam) {
    if (!isValidISODate(dateParam)) {
      return {
        status: 400,
        jsonBody: {
          success: false,
          error: 'date must be a valid ISO date string',
        },
      };
    }
    referenceDate = new Date(dateParam);
  }

  try {
    // Get user for targets
    const user = await getUser(userId);
    const targets: MacroTotals = user?.targets || {
      calories: 2000,
      protein: 50,
      carbs: 250,
      fat: 65,
    };

    // Get date ranges
    const { startDate, endDate } = getDateRange(period, referenceDate);
    const previousRange = getPreviousPeriodRange(period, referenceDate);

    // Get daily summaries for current and previous periods
    const [currentSummaries, previousSummaries] = await Promise.all([
      getDailySummaries(userId, startDate, endDate),
      getDailySummaries(userId, previousRange.startDate, previousRange.endDate),
    ]);

    // Calculate analytics
    const totals = calculateTotals(currentSummaries);
    const previousTotals = calculateTotals(previousSummaries);
    const averages = calculateAverages(currentSummaries, totals);
    const targetComparison = calculateTargetComparison(averages, targets);
    const trends = calculateTrends(totals, previousTotals);

    const response: AnalyticsResponse = {
      period,
      startDate: startDate.split('T')[0],
      endDate: endDate.split('T')[0],
      dailySummaries: currentSummaries,
      totals,
      averages,
      targets,
      targetComparison,
      trends,
    };

    context.log(`Retrieved analytics for user ${userId}, period: ${period}`);

    return {
      status: 200,
      jsonBody: {
        success: true,
        data: response,
      },
    };
  } catch (error) {
    context.error('Error retrieving analytics:', error);
    return {
      status: 500,
      jsonBody: {
        success: false,
        error: 'Failed to retrieve analytics',
      },
    };
  }
}

app.http('getAnalytics', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'analytics',
  handler: getAnalyticsHandler,
});

export { getAnalyticsHandler };
