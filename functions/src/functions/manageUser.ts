import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { authenticateRequest } from '../middleware/authMiddleware';
import {
  getOrCreateUser,
  updateUser as updateUserInDb,
  updateUserTargets as updateUserTargetsInDb,
} from '../services/database';
import { UpdateUserRequest, UpdateUserTargetsRequest } from '../types';

/**
 * Validate update user request
 */
function validateUpdateUserRequest(body: unknown): { valid: boolean; error?: string; data?: UpdateUserRequest } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body is required' };
  }

  const request = body as Record<string, unknown>;
  const data: UpdateUserRequest = {};

  // Validate optional displayName
  if (request.displayName !== undefined) {
    if (typeof request.displayName !== 'string') {
      return { valid: false, error: 'displayName must be a string if provided' };
    }
    data.displayName = request.displayName;
  }

  // Validate optional preferences
  if (request.preferences !== undefined) {
    if (typeof request.preferences !== 'object' || request.preferences === null) {
      return { valid: false, error: 'preferences must be an object if provided' };
    }
    const prefs = request.preferences as Record<string, unknown>;
    
    // Validate dietaryRestrictions
    if (prefs.dietaryRestrictions !== undefined) {
      if (!Array.isArray(prefs.dietaryRestrictions)) {
        return { valid: false, error: 'preferences.dietaryRestrictions must be an array if provided' };
      }
      for (const restriction of prefs.dietaryRestrictions) {
        if (typeof restriction !== 'string') {
          return { valid: false, error: 'preferences.dietaryRestrictions must contain only strings' };
        }
      }
    }

    // Validate units
    if (prefs.units !== undefined) {
      if (prefs.units !== 'metric' && prefs.units !== 'imperial') {
        return { valid: false, error: 'preferences.units must be "metric" or "imperial"' };
      }
    }

    data.preferences = {
      dietaryRestrictions: prefs.dietaryRestrictions as string[] | undefined,
      units: prefs.units as 'metric' | 'imperial' | undefined,
    };
  }

  // Ensure at least one field is being updated
  if (Object.keys(data).length === 0) {
    return { valid: false, error: 'At least one field must be provided for update' };
  }

  return { valid: true, data };
}

/**
 * Validate update targets request
 */
function validateUpdateTargetsRequest(body: unknown): { valid: boolean; error?: string; data?: UpdateUserTargetsRequest } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body is required' };
  }

  const request = body as Record<string, unknown>;
  const data: UpdateUserTargetsRequest = {};

  // Validate optional calories
  if (request.calories !== undefined) {
    if (typeof request.calories !== 'number' || request.calories < 0) {
      return { valid: false, error: 'calories must be a non-negative number if provided' };
    }
    data.calories = request.calories;
  }

  // Validate optional protein
  if (request.protein !== undefined) {
    if (typeof request.protein !== 'number' || request.protein < 0) {
      return { valid: false, error: 'protein must be a non-negative number if provided' };
    }
    data.protein = request.protein;
  }

  // Validate optional carbs
  if (request.carbs !== undefined) {
    if (typeof request.carbs !== 'number' || request.carbs < 0) {
      return { valid: false, error: 'carbs must be a non-negative number if provided' };
    }
    data.carbs = request.carbs;
  }

  // Validate optional fat
  if (request.fat !== undefined) {
    if (typeof request.fat !== 'number' || request.fat < 0) {
      return { valid: false, error: 'fat must be a non-negative number if provided' };
    }
    data.fat = request.fat;
  }

  // Ensure at least one field is being updated
  if (Object.keys(data).length === 0) {
    return { valid: false, error: 'At least one target must be provided for update' };
  }

  return { valid: true, data };
}

/**
 * Get user profile (creates user if doesn't exist)
 * GET /api/user
 */
async function getUserHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing getUser request');

  // Authenticate the request
  const authResult = await authenticateRequest(request);
  if (!authResult.success || !authResult.user) {
    return authResult.error!;
  }

  const { uid, email, name } = authResult.user;

  try {
    // Get or create user (auto-creates on first access)
    const user = await getOrCreateUser(uid, email || '', name);

    return {
      status: 200,
      jsonBody: {
        success: true,
        data: user,
      },
    };
  } catch (error) {
    context.error('Error getting user:', error);
    return {
      status: 500,
      jsonBody: {
        success: false,
        error: 'Failed to get user profile',
      },
    };
  }
}

/**
 * Update user profile
 * PUT /api/user
 */
async function updateUserHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing updateUser request');

  // Authenticate the request
  const authResult = await authenticateRequest(request);
  if (!authResult.success || !authResult.user) {
    return authResult.error!;
  }

  const { uid, email, name } = authResult.user;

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

  const validation = validateUpdateUserRequest(body);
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
    // Ensure user exists first
    await getOrCreateUser(uid, email || '', name);

    // Update the user
    const updatedUser = await updateUserInDb(uid, validation.data);

    if (!updatedUser) {
      return {
        status: 404,
        jsonBody: {
          success: false,
          error: 'User not found',
        },
      };
    }

    context.log(`User profile updated successfully for user ${uid}`);

    return {
      status: 200,
      jsonBody: {
        success: true,
        data: updatedUser,
      },
    };
  } catch (error) {
    context.error('Error updating user:', error);
    return {
      status: 500,
      jsonBody: {
        success: false,
        error: 'Failed to update user profile',
      },
    };
  }
}

/**
 * Update user nutrition targets
 * PUT /api/user/targets
 */
async function updateUserTargetsHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing updateUserTargets request');

  // Authenticate the request
  const authResult = await authenticateRequest(request);
  if (!authResult.success || !authResult.user) {
    return authResult.error!;
  }

  const { uid, email, name } = authResult.user;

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

  const validation = validateUpdateTargetsRequest(body);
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
    // Ensure user exists first
    await getOrCreateUser(uid, email || '', name);

    // Update the targets
    const updatedUser = await updateUserTargetsInDb(uid, validation.data);

    if (!updatedUser) {
      return {
        status: 404,
        jsonBody: {
          success: false,
          error: 'User not found',
        },
      };
    }

    context.log(`User targets updated successfully for user ${uid}`);

    return {
      status: 200,
      jsonBody: {
        success: true,
        data: updatedUser,
      },
    };
  } catch (error) {
    context.error('Error updating user targets:', error);
    return {
      status: 500,
      jsonBody: {
        success: false,
        error: 'Failed to update user targets',
      },
    };
  }
}

// Register the HTTP endpoints
app.http('getUser', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'user',
  handler: getUserHandler,
});

app.http('updateUser', {
  methods: ['PUT'],
  authLevel: 'anonymous',
  route: 'user',
  handler: updateUserHandler,
});

app.http('updateUserTargets', {
  methods: ['PUT'],
  authLevel: 'anonymous',
  route: 'user/targets',
  handler: updateUserTargetsHandler,
});

export {
  getUserHandler,
  updateUserHandler,
  updateUserTargetsHandler,
};
