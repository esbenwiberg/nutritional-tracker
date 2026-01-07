import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { AnalyzeImageRequest, AnalyzeImageResponse, ApiResponse } from '../types/index.js';
import { analyzeFoodImage } from '../services/openai.js';

/**
 * Azure Function to analyze food images using OpenAI Vision API
 * POST /api/analyze-image
 * Body: { image: string } - base64 encoded image
 */
export async function analyzeImage(
  request: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  context.log('Analyze image function processing request.');

  // Validate request method
  if (request.method !== 'POST') {
    return createErrorResponse(405, 'Method not allowed. Use POST.');
  }

  try {
    // Parse request body
    const body = await request.json() as AnalyzeImageRequest;

    // Validate image data
    if (!body || !body.image) {
      return createErrorResponse(400, 'Missing required field: image');
    }

    if (typeof body.image !== 'string') {
      return createErrorResponse(400, 'Invalid image format: expected base64 string');
    }

    // Validate base64 format (basic check)
    if (!isValidBase64Image(body.image)) {
      return createErrorResponse(400, 'Invalid image: must be a valid base64 encoded image');
    }

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      context.error('OPENAI_API_KEY environment variable is not set');
      return createErrorResponse(500, 'Server configuration error: OpenAI API key not configured');
    }

    // Analyze the image
    context.log('Calling OpenAI Vision API...');
    const result = await analyzeFoodImage(body.image);

    if (!result.success || !result.data) {
      context.error('OpenAI analysis failed:', result.error);
      return createErrorResponse(500, result.error || 'Failed to analyze image');
    }

    context.log('Image analysis successful');

    // Return successful response
    const response: ApiResponse<AnalyzeImageResponse> = {
      success: true,
      data: result.data,
    };

    return {
      status: 200,
      jsonBody: response,
      headers: {
        'Content-Type': 'application/json',
      },
    };
  } catch (error) {
    context.error('Error processing analyze-image request:', error);

    if (error instanceof SyntaxError) {
      return createErrorResponse(400, 'Invalid JSON in request body');
    }

    return createErrorResponse(
      500,
      error instanceof Error ? error.message : 'Internal server error'
    );
  }
}

/**
 * Creates a standardized error response
 */
function createErrorResponse(status: number, message: string): HttpResponseInit {
  const response: ApiResponse = {
    success: false,
    error: message,
  };

  return {
    status,
    jsonBody: response,
    headers: {
      'Content-Type': 'application/json',
    },
  };
}

/**
 * Validates that the string is a valid base64 image
 * Accepts both raw base64 and data URL format
 */
function isValidBase64Image(image: string): boolean {
  // Check for data URL format
  if (image.startsWith('data:image/')) {
    const matches = image.match(/^data:image\/(jpeg|jpg|png|gif|webp);base64,/);
    if (!matches) {
      return false;
    }
    // Extract the base64 part and validate
    const base64Part = image.split(',')[1];
    return isValidBase64String(base64Part);
  }

  // Check raw base64
  return isValidBase64String(image);
}

/**
 * Validates that a string is valid base64
 */
function isValidBase64String(str: string): boolean {
  if (!str || str.length === 0) {
    return false;
  }

  // Minimum size check (at least ~75 bytes for a minimal image)
  if (str.length < 100) {
    return false;
  }

  // Check length is valid (must be multiple of 4)
  if (str.length % 4 !== 0) {
    return false;
  }

  // Check for valid base64 characters
  // Base64 uses A-Z, a-z, 0-9, +, /, and = for padding
  // Using a simpler check that allows the full character set
  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    const isValidChar =
      (char >= 'A' && char <= 'Z') ||
      (char >= 'a' && char <= 'z') ||
      (char >= '0' && char <= '9') ||
      char === '+' ||
      char === '/' ||
      char === '=';
    if (!isValidChar) {
      return false;
    }
  }

  return true;
}

// Register the Azure Function
app.http('analyzeImage', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'analyze-image',
  handler: analyzeImage,
});

// Export for testing
export { createErrorResponse, isValidBase64Image };
