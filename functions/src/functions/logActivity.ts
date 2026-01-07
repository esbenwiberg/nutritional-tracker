import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { authenticateRequest } from '../middleware/authMiddleware';
import { createActivity, getActivitiesByDateRange, deleteActivity } from '../services/database';
import { CreateActivityRequest } from '../types';

/**
 * Validate ISO date string format
 */
function isValidISODate(dateString: string): boolean {
  const date = new Date(dateString);
  return !isNaN(date.getTime());
}

/**
 * Validate activity type
 */
function isValidActivityType(type: string): type is CreateActivityRequest['type'] {
  return ['walking', 'running', 'cycling', 'gym', 'swimming', 'other'].includes(type);
}

/**
 * Validate intensity
 */
function isValidIntensity(intensity: string): intensity is CreateActivityRequest['intensity'] {
  return ['light', 'moderate', 'intense'].includes(intensity);
}

/**
 * POST /api/activities
 * Log a new activity
 */
async function createActivityHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing createActivity request');

  // Authenticate the request
  const authResult = await authenticateRequest(request);
  if (!authResult.success || !authResult.user) {
    return authResult.error!;
  }

  const userId = authResult.user.uid;

  // Parse request body
  let body: CreateActivityRequest;
  try {
    body = await request.json() as CreateActivityRequest;
  } catch {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'Invalid JSON body',
      },
    };
  }

  // Validate required fields
  if (!body.date || !body.type || body.duration === undefined || !body.intensity) {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'Missing required fields: date, type, duration, intensity',
      },
    };
  }

  // Validate date
  if (!isValidISODate(body.date)) {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'date must be a valid ISO date string',
      },
    };
  }

  // Validate activity type
  if (!isValidActivityType(body.type)) {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'type must be one of: walking, running, cycling, gym, swimming, other',
      },
    };
  }

  // Validate duration
  if (typeof body.duration !== 'number' || body.duration <= 0) {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'duration must be a positive number (minutes)',
      },
    };
  }

  // Validate intensity
  if (!isValidIntensity(body.intensity)) {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'intensity must be one of: light, moderate, intense',
      },
    };
  }

  try {
    const activity = await createActivity(userId, {
      date: body.date,
      type: body.type,
      duration: body.duration,
      intensity: body.intensity,
      notes: body.notes,
    });

    context.log(`Created activity ${activity._id} for user ${userId}`);

    return {
      status: 201,
      jsonBody: {
        success: true,
        data: activity,
      },
    };
  } catch (error) {
    context.error('Error creating activity:', error);
    return {
      status: 500,
      jsonBody: {
        success: false,
        error: 'Failed to create activity',
      },
    };
  }
}

/**
 * GET /api/activities
 * Get activities for a date range
 */
async function getActivitiesHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing getActivities request');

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
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'startDate must be a valid ISO date string',
      },
    };
  }

  if (endDate && !isValidISODate(endDate)) {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'endDate must be a valid ISO date string',
      },
    };
  }

  // Validate date range logic
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (start > end) {
      return {
        status: 400,
        jsonBody: {
          success: false,
          error: 'startDate must be before or equal to endDate',
        },
      };
    }
  }

  try {
    const activities = await getActivitiesByDateRange(
      userId,
      startDate || undefined,
      endDate || undefined
    );

    context.log(`Retrieved ${activities.length} activities for user ${userId}`);

    return {
      status: 200,
      jsonBody: {
        success: true,
        data: activities,
      },
    };
  } catch (error) {
    context.error('Error retrieving activities:', error);
    return {
      status: 500,
      jsonBody: {
        success: false,
        error: 'Failed to retrieve activities',
      },
    };
  }
}

/**
 * DELETE /api/activities/{id}
 * Delete an activity
 */
async function deleteActivityHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log('Processing deleteActivity request');

  // Authenticate the request
  const authResult = await authenticateRequest(request);
  if (!authResult.success || !authResult.user) {
    return authResult.error!;
  }

  const userId = authResult.user.uid;
  const activityId = request.params.id;

  if (!activityId) {
    return {
      status: 400,
      jsonBody: {
        success: false,
        error: 'Activity ID is required',
      },
    };
  }

  try {
    const deleted = await deleteActivity(activityId, userId);

    if (!deleted) {
      return {
        status: 404,
        jsonBody: {
          success: false,
          error: 'Activity not found',
        },
      };
    }

    context.log(`Deleted activity ${activityId} for user ${userId}`);

    return {
      status: 200,
      jsonBody: {
        success: true,
        data: { deleted: true },
      },
    };
  } catch (error) {
    context.error('Error deleting activity:', error);
    return {
      status: 500,
      jsonBody: {
        success: false,
        error: 'Failed to delete activity',
      },
    };
  }
}

app.http('createActivity', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'activities',
  handler: createActivityHandler,
});

app.http('getActivities', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'activities',
  handler: getActivitiesHandler,
});

app.http('deleteActivity', {
  methods: ['DELETE'],
  authLevel: 'anonymous',
  route: 'activities/{id}',
  handler: deleteActivityHandler,
});

export { createActivityHandler, getActivitiesHandler, deleteActivityHandler };
