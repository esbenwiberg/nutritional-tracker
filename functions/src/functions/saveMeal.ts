import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { authenticateRequest } from '../middleware/authMiddleware';
import { saveMeal as saveMealToDb } from '../services/database';
import { SaveMealRequest, FoodItem } from '../types';
import { 
  ValidationError, 
  DatabaseError,
  createErrorResponse,
  ErrorCode 
} from '../utils/errorHandler';

/**
 * Validate the meal request body
 */
function validateMealRequest(body: unknown): SaveMealRequest {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body is required');
  }

  const request = body as Record<string, unknown>;

  // Validate foods array
  if (!Array.isArray(request.foods)) {
    throw new ValidationError('foods must be an array', ErrorCode.INVALID_INPUT);
  }

  if (request.foods.length === 0) {
    throw new ValidationError('foods array cannot be empty', ErrorCode.INVALID_INPUT);
  }

  // Validate each food item
  for (let i = 0; i < request.foods.length; i++) {
    const food = request.foods[i] as Record<string, unknown>;
    if (!food.name || typeof food.name !== 'string') {
      throw new ValidationError(`foods[${i}].name is required and must be a string`, ErrorCode.INVALID_INPUT);
    }
    if (!food.portion || typeof food.portion !== 'string') {
      throw new ValidationError(`foods[${i}].portion is required and must be a string`, ErrorCode.INVALID_INPUT);
    }
    if (!food.macros || typeof food.macros !== 'object') {
      throw new ValidationError(`foods[${i}].macros is required and must be an object`, ErrorCode.INVALID_INPUT);
    }
    const macros = food.macros as Record<string, unknown>;
    if (typeof macros.calories !== 'number' || typeof macros.protein !== 'number' ||
        typeof macros.carbs !== 'number' || typeof macros.fat !== 'number') {
      throw new ValidationError(`foods[${i}].macros must contain calories, protein, carbs, and fat as numbers`, ErrorCode.INVALID_INPUT);
    }
  }

  // Validate totals
  if (!request.totals || typeof request.totals !== 'object') {
    throw new ValidationError('totals is required and must be an object', ErrorCode.MISSING_FIELD);
  }
  const totals = request.totals as Record<string, unknown>;
  if (typeof totals.calories !== 'number' || typeof totals.protein !== 'number' ||
      typeof totals.carbs !== 'number' || typeof totals.fat !== 'number') {
    throw new ValidationError('totals must contain calories, protein, carbs, and fat as numbers', ErrorCode.INVALID_INPUT);
  }

  // Validate overallMicrobiomeScore
  if (typeof request.overallMicrobiomeScore !== 'number') {
    throw new ValidationError('overallMicrobiomeScore is required and must be a number', ErrorCode.MISSING_FIELD);
  }

  // Validate optional timestamp
  if (request.timestamp !== undefined && typeof request.timestamp !== 'string') {
    throw new ValidationError('timestamp must be a string (ISO format)', ErrorCode.INVALID_INPUT);
  }

  return {
    foods: request.foods as FoodItem[],
    totals: totals as SaveMealRequest['totals'],
    overallMicrobiomeScore: request.overallMicrobiomeScore as number,
    timestamp: request.timestamp as string | undefined,
  };
}

async function saveMealHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing saveMeal request');

  try {
    // Authenticate the request
    const authResult = await authenticateRequest(request);
    if (!authResult.success || !authResult.user) {
      return authResult.error!;
    }

    const userId = authResult.user.uid;

    // Parse request body
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Invalid JSON in request body');
    }

    // Validate request body
    const mealData = validateMealRequest(body);

    // Save the meal to the database
    const savedMeal = await saveMealToDb(userId, mealData);

    context.log(`Meal saved successfully for user ${userId}, meal ID: ${savedMeal._id}`);

    return {
      status: 201,
      jsonBody: {
        success: true,
        data: savedMeal,
      },
    };
  } catch (error) {
    context.error('Error saving meal:', error);
    
    if (error instanceof ValidationError) {
      return createErrorResponse(error);
    }
    
    // Wrap database errors
    if (error instanceof Error && error.message.includes('database')) {
      return createErrorResponse(new DatabaseError('Failed to save meal to database'));
    }
    
    return createErrorResponse(error instanceof Error ? error : new Error('Failed to save meal'));
  }
}

app.http('saveMeal', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'meals',
  handler: saveMealHandler,
});

export default saveMealHandler;
