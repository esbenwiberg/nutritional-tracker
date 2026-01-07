import { HttpRequest, InvocationContext } from '@azure/functions';
import { getMealsHandler } from '../src/functions/getMeals';

// Mock the auth middleware
jest.mock('../src/middleware/authMiddleware', () => ({
  authenticateRequest: jest.fn(),
}));

// Mock the database service
jest.mock('../src/services/database', () => ({
  getMealsByDateRange: jest.fn(),
}));

import { authenticateRequest } from '../src/middleware/authMiddleware';
import { getMealsByDateRange } from '../src/services/database';

const mockAuthenticateRequest = authenticateRequest as jest.MockedFunction<typeof authenticateRequest>;
const mockGetMealsByDateRange = getMealsByDateRange as jest.MockedFunction<typeof getMealsByDateRange>;

describe('getMeals', () => {
  let mockContext: InvocationContext;

  const sampleMeals = [
    {
      _id: 'meal-1',
      userId: 'test-user-id',
      timestamp: '2024-01-15T12:00:00.000Z',
      imageAnalyzed: true,
      foods: [
        {
          name: 'Grilled Chicken',
          portion: '150g',
          macros: { calories: 250, protein: 35, carbs: 0, fat: 10 },
          micros: { iron: 1.5 },
          microbiomeScore: 7,
        },
      ],
      totals: { calories: 250, protein: 35, carbs: 0, fat: 10 },
      overallMicrobiomeScore: 7,
      createdAt: '2024-01-15T12:00:00.000Z',
      updatedAt: '2024-01-15T12:00:00.000Z',
    },
    {
      _id: 'meal-2',
      userId: 'test-user-id',
      timestamp: '2024-01-14T18:00:00.000Z',
      imageAnalyzed: true,
      foods: [
        {
          name: 'Salmon',
          portion: '200g',
          macros: { calories: 400, protein: 40, carbs: 0, fat: 25 },
          micros: { omega3: 2.5 },
          microbiomeScore: 9,
        },
      ],
      totals: { calories: 400, protein: 40, carbs: 0, fat: 25 },
      overallMicrobiomeScore: 9,
      createdAt: '2024-01-14T18:00:00.000Z',
      updatedAt: '2024-01-14T18:00:00.000Z',
    },
  ];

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
        query: new Map(),
      } as unknown as HttpRequest;

      const response = await getMealsHandler(request, mockContext);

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
        query: new Map(),
      } as unknown as HttpRequest;

      const response = await getMealsHandler(request, mockContext);

      expect(response.status).toBe(401);
      expect(response.jsonBody).toHaveProperty('error');
    });
  });

  describe('Date Range Filtering', () => {
    beforeEach(() => {
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: 'test-user-id', email: 'test@example.com' },
      });
    });

    it('should return 400 when startDate is invalid', async () => {
      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'startDate') return 'invalid-date';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getMealsHandler(request, mockContext);

      expect(response.status).toBe(400);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'startDate must be a valid ISO date string',
      });
    });

    it('should return 400 when endDate is invalid', async () => {
      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'endDate') return 'not-a-date';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getMealsHandler(request, mockContext);

      expect(response.status).toBe(400);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'endDate must be a valid ISO date string',
      });
    });

    it('should return 400 when startDate is after endDate', async () => {
      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'startDate') return '2024-01-20T00:00:00.000Z';
            if (key === 'endDate') return '2024-01-10T00:00:00.000Z';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getMealsHandler(request, mockContext);

      expect(response.status).toBe(400);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'startDate must be before or equal to endDate',
      });
    });

    it('should call getMealsByDateRange with date parameters', async () => {
      mockGetMealsByDateRange.mockResolvedValue(sampleMeals);

      const startDate = '2024-01-14T00:00:00.000Z';
      const endDate = '2024-01-15T23:59:59.999Z';

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'startDate') return startDate;
            if (key === 'endDate') return endDate;
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getMealsHandler(request, mockContext);

      expect(response.status).toBe(200);
      expect(mockGetMealsByDateRange).toHaveBeenCalledWith('test-user-id', startDate, endDate);
    });

    it('should call getMealsByDateRange without dates when not provided', async () => {
      mockGetMealsByDateRange.mockResolvedValue(sampleMeals);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: () => null,
        },
      } as unknown as HttpRequest;

      const response = await getMealsHandler(request, mockContext);

      expect(response.status).toBe(200);
      expect(mockGetMealsByDateRange).toHaveBeenCalledWith('test-user-id', undefined, undefined);
    });
  });

  describe('User Isolation', () => {
    it('should only return meals for the authenticated user', async () => {
      const userId = 'user-123';
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: userId, email: 'user123@example.com' },
      });

      const userMeals = sampleMeals.map(meal => ({ ...meal, userId }));
      mockGetMealsByDateRange.mockResolvedValue(userMeals);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: () => null,
        },
      } as unknown as HttpRequest;

      const response = await getMealsHandler(request, mockContext);

      expect(response.status).toBe(200);
      expect(mockGetMealsByDateRange).toHaveBeenCalledWith(userId, undefined, undefined);
      
      // Verify all returned meals belong to the user
      const responseData = response.jsonBody as { success: boolean; data: typeof userMeals };
      expect(responseData.data.every(meal => meal.userId === userId)).toBe(true);
    });

    it('should not return meals from other users', async () => {
      const userId = 'user-123';
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: userId, email: 'user123@example.com' },
      });

      // Database returns empty array because user has no meals
      mockGetMealsByDateRange.mockResolvedValue([]);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: () => null,
        },
      } as unknown as HttpRequest;

      const response = await getMealsHandler(request, mockContext);

      expect(response.status).toBe(200);
      expect(response.jsonBody).toEqual({
        success: true,
        data: [],
      });
    });
  });

  describe('Successful Retrieval', () => {
    beforeEach(() => {
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: 'test-user-id', email: 'test@example.com' },
      });
    });

    it('should return 200 with meals array', async () => {
      mockGetMealsByDateRange.mockResolvedValue(sampleMeals);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: () => null,
        },
      } as unknown as HttpRequest;

      const response = await getMealsHandler(request, mockContext);

      expect(response.status).toBe(200);
      expect(response.jsonBody).toEqual({
        success: true,
        data: sampleMeals,
      });
    });

    it('should return 200 with empty array when no meals exist', async () => {
      mockGetMealsByDateRange.mockResolvedValue([]);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: () => null,
        },
      } as unknown as HttpRequest;

      const response = await getMealsHandler(request, mockContext);

      expect(response.status).toBe(200);
      expect(response.jsonBody).toEqual({
        success: true,
        data: [],
      });
    });

    it('should return 500 when database query fails', async () => {
      mockGetMealsByDateRange.mockRejectedValue(new Error('Database error'));

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: () => null,
        },
      } as unknown as HttpRequest;

      const response = await getMealsHandler(request, mockContext);

      expect(response.status).toBe(500);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'Failed to retrieve meals',
      });
    });
  });
});
