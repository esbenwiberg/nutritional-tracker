import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { authenticateRequest } from '../middleware/authMiddleware';
import {
  createCustomFood as createCustomFoodInDb,
  getCustomFoods as getCustomFoodsFromDb,
  getCustomFoodById,
  updateCustomFood as updateCustomFoodInDb,
  deleteCustomFood as deleteCustomFoodFromDb,
} from '../services/database';
import { CreateCustomFoodRequest, UpdateCustomFoodRequest, Macros } from '../types';

/**
 * Validate macros object
 */
function validateMacros(macros: unknown): { valid: boolean; error?: string } {
  if (!macros || typeof macros !== 'object') {
    return { valid: false, error: 'macros is required and must be an object' };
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
 * Validate create custom food request
 */
function validateCreateRequest(body: unknown): { valid: boolean; error?: string; data?: CreateCustomFoodRequest } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body is required' };
  }

  const request = body as Record<string, unknown>;

  // Validate name
  if (!request.name || typeof request.name !== 'string' || request.name.trim().length === 0) {
    return { valid: false, error: 'name is required and must be a non-empty string' };
  }

  // Validate defaultPortion
  if (!request.defaultPortion || typeof request.defaultPortion !== 'string' || request.defaultPortion.trim().length === 0) {
    return { valid: false, error: 'defaultPortion is required and must be a non-empty string' };
  }

  // Validate macros
  const macrosValidation = validateMacros(request.macros);
  if (!macrosValidation.valid) {
    return { valid: false, error: macrosValidation.error };
  }

  // Validate optional micros
  if (request.micros !== undefined && (typeof request.micros !== 'object' || request.micros === null)) {
    return { valid: false, error: 'micros must be an object if provided' };
  }

  // Validate optional microbiomeScore
  if (request.microbiomeScore !== undefined && typeof request.microbiomeScore !== 'number') {
    return { valid: false, error: 'microbiomeScore must be a number if provided' };
  }

  return {
    valid: true,
    data: {
      name: request.name.trim(),
      defaultPortion: request.defaultPortion.trim(),
      macros: request.macros as Macros,
      micros: request.micros as Record<string, number> | undefined,
      microbiomeScore: request.microbiomeScore as number | undefined,
    },
  };
}

/**
 * Validate update custom food request
 */
function validateUpdateRequest(body: unknown): { valid: boolean; error?: string; data?: UpdateCustomFoodRequest } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body is required' };
  }

  const request = body as Record<string, unknown>;
  const data: UpdateCustomFoodRequest = {};

  // Validate optional name
  if (request.name !== undefined) {
    if (typeof request.name !== 'string' || request.name.trim().length === 0) {
      return { valid: false, error: 'name must be a non-empty string if provided' };
    }
    data.name = request.name.trim();
  }

  // Validate optional defaultPortion
  if (request.defaultPortion !== undefined) {
    if (typeof request.defaultPortion !== 'string' || request.defaultPortion.trim().length === 0) {
      return { valid: false, error: 'defaultPortion must be a non-empty string if provided' };
    }
    data.defaultPortion = request.defaultPortion.trim();
  }

  // Validate optional macros
  if (request.macros !== undefined) {
    const macrosValidation = validateMacros(request.macros);
    if (!macrosValidation.valid) {
      return { valid: false, error: macrosValidation.error };
    }
    data.macros = request.macros as Macros;
  }

  // Validate optional micros
  if (request.micros !== undefined) {
    if (typeof request.micros !== 'object' || request.micros === null) {
      return { valid: false, error: 'micros must be an object if provided' };
    }
    data.micros = request.micros as Record<string, number>;
  }

  // Validate optional microbiomeScore
  if (request.microbiomeScore !== undefined) {
    if (typeof request.microbiomeScore !== 'number') {
      return { valid: false, error: 'microbiomeScore must be a number if provided' };
    }
    data.microbiomeScore = request.microbiomeScore;
  }

  // Ensure at least one field is being updated
  if (Object.keys(data).length === 0) {
    return { valid: false, error: 'At least one field must be provided for update' };
  }

  return { valid: true, data };
}

/**
 * Create a new custom food
 * POST /api/custom-foods
 */
async function createCustomFoodHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing createCustomFood request');

  // Authenticate the request
  const authResult = await authenticateRequest(request);
  if (!authResult.success || !authResult.user) {
    return authResult.error!;
  }

  const userId = authResult.user.uid;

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

  const validation = validateCreateRequest(body);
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
    const customFood = await createCustomFoodInDb(userId, validation.data);

    context.log(`Custom food created successfully for user ${userId}, food ID: ${customFood._id}`);

    return {
      status: 201,
      jsonBody: {
        success: true,
        data: customFood,
      },
    };
  } catch (error) {
    context.error('Error creating custom food:', error);
    return {
      status: 500,
      jsonBody: {
        success: false,
        error: 'Failed to create custom food',
      },
    };
  }
}

/**
 * Get all custom foods for the authenticated user
 * GET /api/custom-foods
 */
async function getCustomFoodsHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing getCustomFoods request');

  // Authenticate the request
  const authResult = await authenticateRequest(request);
  if (!authResult.success || !authResult.user) {
    return authResult.error!;
  }

  const userId = authResult.user.uid;

  try {
    const customFoods = await getCustomFoodsFromDb(userId);

    return {
      status: 200,
      jsonBody: {
        success: true,
        data: customFoods,
      },
    };
  } catch (error) {
    context.error('Error getting custom foods:', error);
    return {
      status: 500,
      jsonBody: {
        success: false,
        error: 'Failed to get custom foods',
      },
    };
  }
}

/**
 * Update a custom food
 * PUT /api/custom-foods/{id}
 */
async function updateCustomFoodHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing updateCustomFood request');

  // Authenticate the request
  const authResult = await authenticateRequest(request);
  if (!authResult.success || !authResult.user) {
    return authResult.error!;
  }

  const userId = authResult.user.uid;
  const foodId = request.params.id;

  if (!foodId) {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'Food ID is required',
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
    // Check if the food exists and belongs to the user
    const existingFood = await getCustomFoodById(foodId, userId);
    if (!existingFood) {
      return {
        status: 404,
        jsonBody: {
          success: false,
          error: 'Custom food not found',
        },
      };
    }

    const updatedFood = await updateCustomFoodInDb(foodId, userId, validation.data);

    if (!updatedFood) {
      return {
        status: 404,
        jsonBody: {
          success: false,
          error: 'Custom food not found',
        },
      };
    }

    context.log(`Custom food updated successfully for user ${userId}, food ID: ${foodId}`);

    return {
      status: 200,
      jsonBody: {
        success: true,
        data: updatedFood,
      },
    };
  } catch (error) {
    context.error('Error updating custom food:', error);
    return {
      status: 500,
      jsonBody: {
        success: false,
        error: 'Failed to update custom food',
      },
    };
  }
}

/**
 * Delete a custom food
 * DELETE /api/custom-foods/{id}
 */
async function deleteCustomFoodHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing deleteCustomFood request');

  // Authenticate the request
  const authResult = await authenticateRequest(request);
  if (!authResult.success || !authResult.user) {
    return authResult.error!;
  }

  const userId = authResult.user.uid;
  const foodId = request.params.id;

  if (!foodId) {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'Food ID is required',
      },
    };
  }

  try {
    // Check if the food exists and belongs to the user
    const existingFood = await getCustomFoodById(foodId, userId);
    if (!existingFood) {
      return {
        status: 404,
        jsonBody: {
          success: false,
          error: 'Custom food not found',
        },
      };
    }

    const deleted = await deleteCustomFoodFromDb(foodId, userId);

    if (!deleted) {
      return {
        status: 404,
        jsonBody: {
          success: false,
          error: 'Custom food not found',
        },
      };
    }

    context.log(`Custom food deleted successfully for user ${userId}, food ID: ${foodId}`);

    return {
      status: 200,
      jsonBody: {
        success: true,
        message: 'Custom food deleted successfully',
      },
    };
  } catch (error) {
    context.error('Error deleting custom food:', error);
    return {
      status: 500,
      jsonBody: {
        success: false,
        error: 'Failed to delete custom food',
      },
    };
  }
}

// Register the HTTP endpoints
app.http('createCustomFood', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'custom-foods',
  handler: createCustomFoodHandler,
});

app.http('getCustomFoods', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'custom-foods',
  handler: getCustomFoodsHandler,
});

app.http('updateCustomFood', {
  methods: ['PUT'],
  authLevel: 'anonymous',
  route: 'custom-foods/{id}',
  handler: updateCustomFoodHandler,
});

app.http('deleteCustomFood', {
  methods: ['DELETE'],
  authLevel: 'anonymous',
  route: 'custom-foods/{id}',
  handler: deleteCustomFoodHandler,
});

export {
  createCustomFoodHandler,
  getCustomFoodsHandler,
  updateCustomFoodHandler,
  deleteCustomFoodHandler,
};
