import { HttpRequest, HttpResponseInit } from '@azure/functions';
import { verifyIdToken, DecodedToken } from '../services/auth';

// Note: We don't extend HttpRequest because it has a conflicting 'user' property.
// Instead, we use AuthResult to pass the authenticated user separately.
export interface AuthenticatedUser {
  user: DecodedToken;
}

export interface AuthResult {
  success: boolean;
  user?: DecodedToken;
  error?: HttpResponseInit;
}

/**
 * Extract the Bearer token from the Authorization header
 * @param authHeader - The Authorization header value
 * @returns The token string or null if not found
 */
function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return null;
  }

  return parts[1];
}

/**
 * Authenticate a request by validating the Firebase JWT token
 * @param request - The HTTP request to authenticate
 * @returns AuthResult with success status and user info or error response
 */
export async function authenticateRequest(request: HttpRequest): Promise<AuthResult> {
  const authHeader = request.headers.get('authorization');
  const token = extractBearerToken(authHeader);

  if (!token) {
    return {
      success: false,
      error: {
        status: 401,
        jsonBody: {
          success: false,
          error: 'Missing or invalid Authorization header. Expected: Bearer <token>',
        },
      },
    };
  }

  try {
    const user = await verifyIdToken(token);
    return {
      success: true,
      user,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Token verification failed';
    return {
      success: false,
      error: {
        status: 401,
        jsonBody: {
          success: false,
          error: errorMessage,
        },
      },
    };
  }
}

/**
 * Create an unauthorized response
 * @param message - Optional custom error message
 * @returns HTTP 401 response
 */
export function unauthorizedResponse(message?: string): HttpResponseInit {
  return {
    status: 401,
    jsonBody: {
      success: false,
      error: message || 'Unauthorized',
    },
  };
}

/**
 * Create a forbidden response
 * @param message - Optional custom error message
 * @returns HTTP 403 response
 */
export function forbiddenResponse(message?: string): HttpResponseInit {
  return {
    status: 403,
    jsonBody: {
      success: false,
      error: message || 'Forbidden',
    },
  };
}
