import { HttpRequest, InvocationContext } from '@azure/functions';
import { analyzeImage, createErrorResponse } from '../src/functions/analyzeImage';
import * as openaiService from '../src/services/openai';

// Mock the OpenAI service
jest.mock('../src/services/openai', () => ({
  analyzeFoodImage: jest.fn(),
  parseNutritionResponse: jest.fn(),
  getOpenAIClient: jest.fn(),
}));

const mockAnalyzeFoodImage = openaiService.analyzeFoodImage as jest.MockedFunction<
  typeof openaiService.analyzeFoodImage
>;

describe('analyzeImage function', () => {
  let mockContext: InvocationContext;
  const originalEnv = process.env;

  // Mock successful OpenAI response
  const mockSuccessfulResponse = {
    success: true,
    data: {
      foods: [
        {
          name: 'Apple',
          portion: '1 medium (182g)',
          macros: {
            calories: 95,
            protein: 0.5,
            carbs: 25,
            fat: 0.3,
          },
          micros: {
            fiber: 4.4,
            vitaminC: 8.4,
            potassium: 195,
          },
          microbiomeScore: 7,
        },
      ],
      totals: {
        calories: 95,
        protein: 0.5,
        carbs: 25,
        fat: 0.3,
      },
      overallMicrobiomeScore: 7,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv, OPENAI_API_KEY: 'test-api-key' };

    mockContext = {
      log: jest.fn(),
      trace: jest.fn(),
      debug: jest.fn(),
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    } as unknown as InvocationContext;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  function createMockRequest(
    method: string,
    body?: unknown
  ): HttpRequest {
    return {
      method,
      url: 'http://localhost:7071/api/analyze-image',
      headers: new Headers({ 'Content-Type': 'application/json' }),
      query: new URLSearchParams(),
      params: {},
      json: jest.fn().mockResolvedValue(body),
    } as unknown as HttpRequest;
  }

  // Generate a valid base64 string for testing (200+ chars, divisible by 4)
  const generateValidBase64 = (): string => {
    // Create a string of valid base64 characters that's > 100 chars and divisible by 4
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let result = '';
    for (let i = 0; i < 200; i++) {
      result += chars[i % chars.length];
    }
    return result; // 200 chars, divisible by 4
  };

  const validBase64Image = generateValidBase64();
  const validDataUrlImage = `data:image/png;base64,${validBase64Image}`;

  describe('HTTP method validation', () => {
    it('should reject non-POST requests', async () => {
      const mockRequest = createMockRequest('GET');

      const response = await analyzeImage(mockRequest, mockContext);

      expect(response.status).toBe(405);
      expect((response.jsonBody as { error: string }).error).toBe(
        'Method not allowed. Use POST.'
      );
    });
  });

  describe('Request body validation', () => {
    it('should reject requests without image field', async () => {
      const mockRequest = createMockRequest('POST', {});

      const response = await analyzeImage(mockRequest, mockContext);

      expect(response.status).toBe(400);
      expect((response.jsonBody as { error: string }).error).toBe(
        'Missing required field: image'
      );
    });

    it('should reject requests with non-string image', async () => {
      const mockRequest = createMockRequest('POST', { image: 12345 });

      const response = await analyzeImage(mockRequest, mockContext);

      expect(response.status).toBe(400);
      expect((response.jsonBody as { error: string }).error).toBe(
        'Invalid image format: expected base64 string'
      );
    });

    it('should reject invalid base64 images', async () => {
      const mockRequest = createMockRequest('POST', { image: 'not-valid-base64!' });

      const response = await analyzeImage(mockRequest, mockContext);

      expect(response.status).toBe(400);
      expect((response.jsonBody as { error: string }).error).toBe(
        'Invalid image: must be a valid base64 encoded image'
      );
    });

    it('should reject invalid JSON body', async () => {
      const mockRequest = {
        method: 'POST',
        url: 'http://localhost:7071/api/analyze-image',
        headers: new Headers(),
        query: new URLSearchParams(),
        params: {},
        json: jest.fn().mockRejectedValue(new SyntaxError('Invalid JSON')),
      } as unknown as HttpRequest;

      const response = await analyzeImage(mockRequest, mockContext);

      expect(response.status).toBe(400);
      expect((response.jsonBody as { error: string }).error).toBe(
        'Invalid JSON in request body'
      );
    });
  });

  describe('OpenAI API key validation', () => {
    it('should return error when OPENAI_API_KEY is not set', async () => {
      delete process.env.OPENAI_API_KEY;
      const mockRequest = createMockRequest('POST', { image: validBase64Image });

      const response = await analyzeImage(mockRequest, mockContext);

      expect(response.status).toBe(500);
      expect((response.jsonBody as { error: string }).error).toBe(
        'Server configuration error: OpenAI API key not configured'
      );
    });
  });

  describe('Successful image analysis', () => {
    it('should return nutrition data for valid image', async () => {
      mockAnalyzeFoodImage.mockResolvedValue(mockSuccessfulResponse);
      const mockRequest = createMockRequest('POST', { image: validBase64Image });

      const response = await analyzeImage(mockRequest, mockContext);

      expect(response.status).toBe(200);
      expect((response.jsonBody as { success: boolean }).success).toBe(true);
      expect((response.jsonBody as { data: unknown }).data).toEqual(
        mockSuccessfulResponse.data
      );
    });

    it('should accept data URL format images', async () => {
      mockAnalyzeFoodImage.mockResolvedValue(mockSuccessfulResponse);
      const mockRequest = createMockRequest('POST', { image: validDataUrlImage });

      const response = await analyzeImage(mockRequest, mockContext);

      expect(response.status).toBe(200);
      expect(mockAnalyzeFoodImage).toHaveBeenCalledWith(validDataUrlImage);
    });

    it('should call analyzeFoodImage with the image', async () => {
      mockAnalyzeFoodImage.mockResolvedValue(mockSuccessfulResponse);
      const mockRequest = createMockRequest('POST', { image: validBase64Image });

      await analyzeImage(mockRequest, mockContext);

      expect(mockAnalyzeFoodImage).toHaveBeenCalledWith(validBase64Image);
    });
  });

  describe('OpenAI API error handling', () => {
    it('should handle OpenAI API failures', async () => {
      mockAnalyzeFoodImage.mockResolvedValue({
        success: false,
        error: 'Rate limit exceeded. Please try again later.',
      });
      const mockRequest = createMockRequest('POST', { image: validBase64Image });

      const response = await analyzeImage(mockRequest, mockContext);

      expect(response.status).toBe(500);
      expect((response.jsonBody as { error: string }).error).toBe(
        'Rate limit exceeded. Please try again later.'
      );
    });

    it('should handle unexpected errors', async () => {
      mockAnalyzeFoodImage.mockRejectedValue(new Error('Network error'));
      const mockRequest = createMockRequest('POST', { image: validBase64Image });

      const response = await analyzeImage(mockRequest, mockContext);

      expect(response.status).toBe(500);
      expect((response.jsonBody as { error: string }).error).toBe('Network error');
    });
  });

  describe('Response format', () => {
    it('should return JSON content type', async () => {
      mockAnalyzeFoodImage.mockResolvedValue(mockSuccessfulResponse);
      const mockRequest = createMockRequest('POST', { image: validBase64Image });

      const response = await analyzeImage(mockRequest, mockContext);

      expect(response.headers).toBeDefined();
      const headers = response.headers as Record<string, string>;
      expect(headers['Content-Type']).toBe('application/json');
    });

    it('should log the request processing', async () => {
      mockAnalyzeFoodImage.mockResolvedValue(mockSuccessfulResponse);
      const mockRequest = createMockRequest('POST', { image: validBase64Image });

      await analyzeImage(mockRequest, mockContext);

      expect(mockContext.log).toHaveBeenCalledWith(
        'Analyze image function processing request.'
      );
    });
  });
});

describe('createErrorResponse helper', () => {
  it('should create proper error response structure', () => {
    const response = createErrorResponse(400, 'Test error message');

    expect(response.status).toBe(400);
    expect(response.jsonBody).toEqual({
      success: false,
      error: 'Test error message',
    });
    expect((response.headers as Record<string, string>)['Content-Type']).toBe(
      'application/json'
    );
  });
});

describe('parseNutritionResponse', () => {
  // Import the function directly from the service
  let parseNutritionResponse: typeof import('../src/services/openai').parseNutritionResponse;

  beforeAll(() => {
    // Reset the mock to get the actual implementation
    jest.unmock('../src/services/openai');
    // Re-import to get the actual function
    parseNutritionResponse = jest.requireActual('../src/services/openai').parseNutritionResponse;
  });

  it('should parse valid JSON response', () => {
    const validResponse = JSON.stringify({
      foods: [
        {
          name: 'Banana',
          portion: '1 medium',
          macros: { calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
          micros: { fiber: 3.1, potassium: 422 },
          microbiomeScore: 6,
        },
      ],
      totals: { calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
      overallMicrobiomeScore: 6,
    });

    const result = parseNutritionResponse(validResponse);

    expect(result).not.toBeNull();
    expect(result?.foods).toHaveLength(1);
    expect(result?.foods[0].name).toBe('Banana');
    expect(result?.totals.calories).toBe(105);
    expect(result?.overallMicrobiomeScore).toBe(6);
  });

  it('should handle JSON with extra text', () => {
    const responseWithText = `Here is the analysis:
    {
      "foods": [{ "name": "Apple", "portion": "1 medium", "macros": { "calories": 95, "protein": 0.5, "carbs": 25, "fat": 0.3 }, "micros": {}, "microbiomeScore": 7 }],
      "totals": { "calories": 95, "protein": 0.5, "carbs": 25, "fat": 0.3 },
      "overallMicrobiomeScore": 7
    }
    That's the nutritional breakdown.`;

    const result = parseNutritionResponse(responseWithText);

    expect(result).not.toBeNull();
    expect(result?.foods[0].name).toBe('Apple');
  });

  it('should return null for invalid JSON', () => {
    const result = parseNutritionResponse('not valid json');
    expect(result).toBeNull();
  });

  it('should return null for missing foods array', () => {
    const result = parseNutritionResponse('{ "totals": {} }');
    expect(result).toBeNull();
  });

  it('should normalize missing fields with defaults', () => {
    const minimalResponse = JSON.stringify({
      foods: [{ name: 'Unknown' }],
    });

    const result = parseNutritionResponse(minimalResponse);

    expect(result).not.toBeNull();
    expect(result?.foods[0].portion).toBe('Unknown portion');
    expect(result?.foods[0].macros.calories).toBe(0);
    expect(result?.foods[0].microbiomeScore).toBe(5);
  });

  it('should clamp microbiome scores to valid range', () => {
    const responseWithInvalidScores = JSON.stringify({
      foods: [
        {
          name: 'Test',
          portion: '1 serving',
          macros: { calories: 100, protein: 5, carbs: 10, fat: 5 },
          micros: {},
          microbiomeScore: 15, // Should be clamped to 10
        },
      ],
      totals: { calories: 100, protein: 5, carbs: 10, fat: 5 },
      overallMicrobiomeScore: -5, // Should be clamped to 1
    });

    const result = parseNutritionResponse(responseWithInvalidScores);

    expect(result?.foods[0].microbiomeScore).toBe(10);
    expect(result?.overallMicrobiomeScore).toBe(1);
  });
});
