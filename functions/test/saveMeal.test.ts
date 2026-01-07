import { HttpRequest, InvocationContext } from '@azure/functions';
import saveMealHandler from '../src/functions/saveMeal';

// Mock the auth middleware
jest.mock('../src/middleware/authMiddleware', () => ({
  authenticateRequest: jest.fn(),
}));

// Mock the database service
jest.mock('../src/services/database', () => ({
  saveMeal: jest.fn(),
}));

import { authenticateRequest } from '../src/middleware/authMiddleware';
import { saveMeal } from '../src/services/database';

const mockAuthenticateRequest = authenticateRequest as jest.MockedFunction<typeof authenticateRequest>;
const mockSaveMeal = saveMeal as jest.MockedFunction<typeof saveMeal>;

describe('saveMeal', () => {
  let mockContext: InvocationContext;

  const validMealData = {
    foods: [
      {
        name: 'Grilled Chicken',
        portion: '150g',
        macros: {
          calories: 250,
          protein: 35,
          carbs: 0,
          fat: 10,
        },
        micros: {
          iron: 1.5,
          zinc: 3.0,
        },
        microbiomeScore: 7,
      },
    ],
    totals: {
      calories: 250,
      protein: 35,
      carbs: 0,
      fat: 10,
    },
    overallMicrobiomeScore: 7,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockContext = {
      log: jest.fn(),
      error: jest.fn(),
    } as unknown as InvocationContext;
  });

  describe('Authentication', () => {
    it('should return 401 when no authorization header is provided', async () => {
      mockAuthenticateRequest.mockResolvedValue({
        success: false,
        error: {
          status: 401,
          jsonBody: {
            success: false,
            error: 'Missing or invalid Authorization header',
          },
        },
      });

      const request = {
        headers: new Map(),
        json: jest.fn().mockResolvedValue(validMealData),
      } as unknown as HttpRequest;

      const response = await saveMealHandler(request, mockContext);

      expect(response.status).toBe(401);
      expect(response.jsonBody).toHaveProperty('error');
    });

    it('should return 401 when token is invalid', async () => {
      mockAuthenticateRequest.mockResolvedValue({
        success: false,
        error: {
          status: 401,
          jsonBody: {
            success: false,
            error: 'Invalid or expired token',
          },
        },
      });

      const request = {
        headers: new Map([['authorization', 'Bearer invalid-token']]),
        json: jest.fn().mockResolvedValue(validMealData),
      } as unknown as HttpRequest;

      const response = await saveMealHandler(request, mockContext);

      expect(response.status).toBe(401);
      expect(response.jsonBody).toHaveProperty('error');
    });
  });

  describe('Validation', () => {
    beforeEach(() => {
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: 'test-user-id', email: 'test@example.com' },
      });
    });

    it('should return 400 when request body is empty', async () => {
      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        json: jest.fn().mockResolvedValue(null),
      } as unknown as HttpRequest;

      const response = await saveMealHandler(request, mockContext);

      expect(response.status).toBe(400);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'Request body is required',
      });
    });

    it('should return 400 when foods array is missing', async () => {
      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        json: jest.fn().mockResolvedValue({
          totals: validMealData.totals,
          overallMicrobiomeScore: 7,
        }),
      } as unknown as HttpRequest;

      const response = await saveMealHandler(request, mockContext);

      expect(response.status).toBe(400);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'foods must be an array',
      });
    });

    it('should return 400 when foods array is empty', async () => {
      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        json: jest.fn().mockResolvedValue({
          foods: [],
          totals: validMealData.totals,
          overallMicrobiomeScore: 7,
        }),
      } as unknown as HttpRequest;

      const response = await saveMealHandler(request, mockContext);

      expect(response.status).toBe(400);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'foods array cannot be empty',
      });
    });

    it('should return 400 when food item is missing required fields', async () => {
      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        json: jest.fn().mockResolvedValue({
          foods: [{ name: 'Chicken' }], // Missing portion and macros
          totals: validMealData.totals,
          overallMicrobiomeScore: 7,
        }),
      } as unknown as HttpRequest;

      const response = await saveMealHandler(request, mockContext);

      expect(response.status).toBe(400);
      expect(response.jsonBody?.error).toContain('portion');
    });

    it('should return 400 when totals is missing', async () => {
      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        json: jest.fn().mockResolvedValue({
          foods: validMealData.foods,
          overallMicrobiomeScore: 7,
        }),
      } as unknown as HttpRequest;

      const response = await saveMealHandler(request, mockContext);

      expect(response.status).toBe(400);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'totals is required and must be an object',
      });
    });

    it('should return 400 when overallMicrobiomeScore is missing', async () => {
      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        json: jest.fn().mockResolvedValue({
          foods: validMealData.foods,
          totals: validMealData.totals,
        }),
      } as unknown as HttpRequest;

      const response = await saveMealHandler(request, mockContext);

      expect(response.status).toBe(400);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'overallMicrobiomeScore is required and must be a number',
      });
    });

    it('should return 400 when JSON is invalid', async () => {
      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        json: jest.fn().mockRejectedValue(new Error('Invalid JSON')),
      } as unknown as HttpRequest;

      const response = await saveMealHandler(request, mockContext);

      expect(response.status).toBe(400);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'Invalid JSON in request body',
      });
    });
  });

  describe('Successful Save', () => {
    beforeEach(() => {
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: 'test-user-id', email: 'test@example.com' },
      });
    });

    it('should save meal and return 201 with saved data', async () => {
      const savedMeal = {
        _id: 'generated-meal-id',
        userId: 'test-user-id',
        timestamp: '2024-01-15T12:00:00.000Z',
        imageAnalyzed: true,
        foods: validMealData.foods,
        totals: validMealData.totals,
        overallMicrobiomeScore: validMealData.overallMicrobiomeScore,
        createdAt: '2024-01-15T12:00:00.000Z',
        updatedAt: '2024-01-15T12:00:00.000Z',
      };

      mockSaveMeal.mockResolvedValue(savedMeal);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        json: jest.fn().mockResolvedValue(validMealData),
      } as unknown as HttpRequest;

      const response = await saveMealHandler(request, mockContext);

      expect(response.status).toBe(201);
      expect(response.jsonBody).toEqual({
        success: true,
        data: savedMeal,
      });
      expect(mockSaveMeal).toHaveBeenCalledWith('test-user-id', expect.objectContaining({
        foods: validMealData.foods,
        totals: validMealData.totals,
        overallMicrobiomeScore: validMealData.overallMicrobiomeScore,
      }));
    });

    it('should use provided timestamp when specified', async () => {
      const customTimestamp = '2024-01-10T08:00:00.000Z';
      const mealDataWithTimestamp = {
        ...validMealData,
        timestamp: customTimestamp,
      };

      mockSaveMeal.mockResolvedValue({
        _id: 'generated-meal-id',
        userId: 'test-user-id',
        timestamp: customTimestamp,
        imageAnalyzed: true,
        foods: validMealData.foods,
        totals: validMealData.totals,
        overallMicrobiomeScore: validMealData.overallMicrobiomeScore,
        createdAt: '2024-01-15T12:00:00.000Z',
        updatedAt: '2024-01-15T12:00:00.000Z',
      });

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        json: jest.fn().mockResolvedValue(mealDataWithTimestamp),
      } as unknown as HttpRequest;

      const response = await saveMealHandler(request, mockContext);

      expect(response.status).toBe(201);
      expect(mockSaveMeal).toHaveBeenCalledWith('test-user-id', expect.objectContaining({
        timestamp: customTimestamp,
      }));
    });

    it('should return 500 when database save fails', async () => {
      mockSaveMeal.mockRejectedValue(new Error('Database error'));

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        json: jest.fn().mockResolvedValue(validMealData),
      } as unknown as HttpRequest;

      const response = await saveMealHandler(request, mockContext);

      expect(response.status).toBe(500);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'Failed to save meal',
      });
    });
  });
});
