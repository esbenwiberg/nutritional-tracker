import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { authenticateRequest } from '../middleware/authMiddleware';
import { getMealsByDateRange, getMealById } from '../services/database';
import { 
  ValidationError, 
  NotFoundError,
  DatabaseError,
  createErrorResponse,
  ErrorCode 
} from '../utils/errorHandler';

/**
 * Validate ISO date string format
 */
function isValidISODate(dateString: string): boolean {
  const date = new Date(dateString);
  return !isNaN(date.getTime());
}

async function getMealsHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing getMeals request');

  try {
    // Authenticate the request
    const authResult = await authenticateRequest(request);
    if (!authResult.success || !authResult.user) {
      return authResult.error!;
    }

    const userId = authResult.user.uid;

    // Parse query parameters
    const startDate = request.query.get('startDate');
    const endDate = request.query.get('endDate');

    // Validate date parameters if provided
    if (startDate && !isValidISODate(startDate)) {
      throw new ValidationError('startDate must be a valid ISO date string', ErrorCode.INVALID_INPUT);
    }

    if (endDate && !isValidISODate(endDate)) {
      throw new ValidationError('endDate must be a valid ISO date string', ErrorCode.INVALID_INPUT);
    }

    // Validate date range logic
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (start > end) {
        throw new ValidationError('startDate must be before or equal to endDate', ErrorCode.INVALID_INPUT);
      }
    }

    // Get meals from the database
    const meals = await getMealsByDateRange(
      userId,
      startDate || undefined,
      endDate || undefined
    );

    context.log(`Retrieved ${meals.length} meals for user ${userId}`);

    return {
      status: 200,
      jsonBody: {
        success: true,
        data: meals,
      },
    };
  } catch (error) {
    context.error('Error retrieving meals:', error);
    
    if (error instanceof ValidationError) {
      return createErrorResponse(error);
    }
    
    return createErrorResponse(
      error instanceof Error 
        ? new DatabaseError('Failed to retrieve meals') 
        : new Error('Failed to retrieve meals')
    );
  }
}

/**
 * Get a single meal by ID
 * GET /api/meals/{id}
 */
async function getMealByIdHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing getMealById request');

  try {
    // Authenticate the request
    const authResult = await authenticateRequest(request);
    if (!authResult.success || !authResult.user) {
      return authResult.error!;
    }

    const userId = authResult.user.uid;
    const mealId = request.params.id;

    if (!mealId) {
      throw new ValidationError('Meal ID is required', ErrorCode.MISSING_FIELD);
    }

    const meal = await getMealById(mealId, userId);

    if (!meal) {
      throw new NotFoundError('Meal not found');
    }

    context.log(`Retrieved meal ${mealId} for user ${userId}`);

    return {
      status: 200,
      jsonBody: {
        success: true,
        data: meal,
      },
    };
  } catch (error) {
    context.error('Error retrieving meal:', error);
    
    if (error instanceof ValidationError || error instanceof NotFoundError) {
      return createErrorResponse(error);
    }
    
    return createErrorResponse(
      error instanceof Error 
        ? new DatabaseError('Failed to retrieve meal') 
        : new Error('Failed to retrieve meal')
    );
  }
}

app.http('getMeals', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'meals',
  handler: getMealsHandler,
});

app.http('getMealById', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'meals/{id}',
  handler: getMealByIdHandler,
});

export { getMealsHandler, getMealByIdHandler };
