import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { authenticateRequest } from '../middleware/authMiddleware';
import {
  getMealById,
  updateMeal as updateMealInDb,
  deleteMeal as deleteMealFromDb,
} from '../services/database';
import { UpdateMealRequest, FoodItem, MacroTotals } from '../types';

/**
 * Validate macros object
 */
function validateMacros(macros: unknown): { valid: boolean; error?: string } {
  if (!macros || typeof macros !== 'object') {
    return { valid: false, error: 'macros must be an object' };
  }
  const m = macros as Record<string, unknown>;
  if (typeof m.calories !== 'number' || m.calories < 0) {
    return { valid: false, error: 'macros.calories must be a non-negative number' };
  }
  if (typeof m.protein !== 'number' || m.protein < 0) {
    return { valid: false, error: 'macros.protein must be a non-negative number' };
  }
  if (typeof m.carbs !== 'number' || m.carbs < 0) {
    return { valid: false, error: 'macros.carbs must be a non-negative number' };
  }
  if (typeof m.fat !== 'number' || m.fat < 0) {
    return { valid: false, error: 'macros.fat must be a non-negative number' };
  }
  return { valid: true };
}

/**
 * Validate food item
 */
function validateFoodItem(food: unknown, index: number): { valid: boolean; error?: string } {
  if (!food || typeof food !== 'object') {
    return { valid: false, error: `foods[${index}] must be an object` };
  }
  const f = food as Record<string, unknown>;
  
  if (!f.name || typeof f.name !== 'string') {
    return { valid: false, error: `foods[${index}].name is required and must be a string` };
  }
  if (!f.portion || typeof f.portion !== 'string') {
    return { valid: false, error: `foods[${index}].portion is required and must be a string` };
  }
  
  const macrosValidation = validateMacros(f.macros);
  if (!macrosValidation.valid) {
    return { valid: false, error: `foods[${index}].${macrosValidation.error}` };
  }
  
  return { valid: true };
}

/**
 * Validate update meal request
 */
function validateUpdateRequest(body: unknown): { valid: boolean; error?: string; data?: UpdateMealRequest } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body is required' };
  }

  const request = body as Record<string, unknown>;
  const data: UpdateMealRequest = {};

  // Validate optional foods array
  if (request.foods !== undefined) {
    if (!Array.isArray(request.foods)) {
      return { valid: false, error: 'foods must be an array if provided' };
    }
    if (request.foods.length === 0) {
      return { valid: false, error: 'foods array cannot be empty if provided' };
    }
    
    for (let i = 0; i < request.foods.length; i++) {
      const validation = validateFoodItem(request.foods[i], i);
      if (!validation.valid) {
        return { valid: false, error: validation.error };
      }
    }
    
    data.foods = request.foods as FoodItem[];
  }

  // Validate optional totals
  if (request.totals !== undefined) {
    const totalsValidation = validateMacros(request.totals);
    if (!totalsValidation.valid) {
      return { valid: false, error: `totals.${totalsValidation.error}` };
    }
    data.totals = request.totals as MacroTotals;
  }

  // Validate optional overallMicrobiomeScore
  if (request.overallMicrobiomeScore !== undefined) {
    if (typeof request.overallMicrobiomeScore !== 'number') {
      return { valid: false, error: 'overallMicrobiomeScore must be a number if provided' };
    }
    data.overallMicrobiomeScore = request.overallMicrobiomeScore;
  }

  // Ensure at least one field is being updated
  if (Object.keys(data).length === 0) {
    return { valid: false, error: 'At least one field must be provided for update' };
  }

  return { valid: true, data };
}

/**
 * Update a meal
 * PUT /api/meals/{id}
 */
async function updateMealHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing updateMeal request');

  // Authenticate the request
  const authResult = await authenticateRequest(request);
  if (!authResult.success || !authResult.user) {
    return authResult.error!;
  }

  const userId = authResult.user.uid;
  const mealId = request.params.id;

  if (!mealId) {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'Meal ID is required',
      },
    };
  }

  // Parse and validate request body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'Invalid JSON in request body',
      },
    };
  }

  const validation = validateUpdateRequest(body);
  if (!validation.valid || !validation.data) {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: validation.error,
      },
    };
  }

  try {
    // Check if the meal exists and belongs to the user
    const existingMeal = await getMealById(mealId, userId);
    if (!existingMeal) {
      return {
        status: 404,
        jsonBody: {
          success: false,
          error: 'Meal not found',
        },
      };
    }

    const updatedMeal = await updateMealInDb(mealId, userId, validation.data);

    if (!updatedMeal) {
      return {
        status: 404,
        jsonBody: {
          success: false,
          error: 'Meal not found',
        },
      };
    }

    context.log(`Meal updated successfully for user ${userId}, meal ID: ${mealId}`);

    return {
      status: 200,
      jsonBody: {
        success: true,
        data: updatedMeal,
      },
    };
  } catch (error) {
    context.error('Error updating meal:', error);
    return {
      status: 500,
      jsonBody: {
        success: false,
        error: 'Failed to update meal',
      },
    };
  }
}

/**
 * Delete a meal
 * DELETE /api/meals/{id}
 */
async function deleteMealHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing deleteMeal request');

  // Authenticate the request
  const authResult = await authenticateRequest(request);
  if (!authResult.success || !authResult.user) {
    return authResult.error!;
  }

  const userId = authResult.user.uid;
  const mealId = request.params.id;

  if (!mealId) {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'Meal ID is required',
      },
    };
  }

  try {
    // Check if the meal exists and belongs to the user
    const existingMeal = await getMealById(mealId, userId);
    if (!existingMeal) {
      return {
        status: 404,
        jsonBody: {
          success: false,
          error: 'Meal not found',
        },
      };
    }

    const deleted = await deleteMealFromDb(mealId, userId);

    if (!deleted) {
      return {
        status: 404,
        jsonBody: {
          success: false,
          error: 'Meal not found',
        },
      };
    }

    context.log(`Meal deleted successfully for user ${userId}, meal ID: ${mealId}`);

    return {
      status: 200,
      jsonBody: {
        success: true,
        message: 'Meal deleted successfully',
      },
    };
  } catch (error) {
    context.error('Error deleting meal:', error);
    return {
      status: 500,
      jsonBody: {
        success: false,
        error: 'Failed to delete meal',
      },
    };
  }
}

// Register the HTTP endpoints
app.http('updateMeal', {
  methods: ['PUT'],
  authLevel: 'anonymous',
  route: 'meals/{id}',
  handler: updateMealHandler,
});

app.http('deleteMeal', {
  methods: ['DELETE'],
  authLevel: 'anonymous',
  route: 'meals/{id}',
  handler: deleteMealHandler,
});

export { updateMealHandler, deleteMealHandler };
