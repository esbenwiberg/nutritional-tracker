import { HttpRequest, InvocationContext } from '@azure/functions';
import { getAnalyticsHandler } from '../src/functions/getAnalytics';

// Mock the auth middleware
jest.mock('../src/middleware/authMiddleware', () => ({
  authenticateRequest: jest.fn(),
}));

// Mock the database service
jest.mock('../src/services/database', () => ({
  getDailySummaries: jest.fn(),
  getUser: jest.fn(),
}));

import { authenticateRequest } from '../src/middleware/authMiddleware';
import { getDailySummaries, getUser } from '../src/services/database';

const mockAuthenticateRequest = authenticateRequest as jest.MockedFunction<typeof authenticateRequest>;
const mockGetDailySummaries = getDailySummaries as jest.MockedFunction<typeof getDailySummaries>;
const mockGetUser = getUser as jest.MockedFunction<typeof getUser>;

describe('getAnalytics', () => {
  let mockContext: InvocationContext;

  const sampleDailySummaries = [
    {
      date: '2024-01-15',
      totalCalories: 2100,
      totalProtein: 120,
      totalCarbs: 200,
      totalFat: 80,
      mealCount: 3,
      averageMicrobiomeScore: 7.5,
    },
    {
      date: '2024-01-14',
      totalCalories: 1900,
      totalProtein: 100,
      totalCarbs: 180,
      totalFat: 70,
      mealCount: 3,
      averageMicrobiomeScore: 8.0,
    },
    {
      date: '2024-01-13',
      totalCalories: 2200,
      totalProtein: 130,
      totalCarbs: 220,
      totalFat: 85,
      mealCount: 4,
      averageMicrobiomeScore: 6.5,
    },
  ];

  const sampleUser = {
    _id: 'user-mongo-id',
    firebaseUid: 'test-user-id',
    email: 'test@example.com',
    targets: {
      calories: 2000,
      protein: 100,
      carbs: 250,
      fat: 65,
    },
    preferences: {
      units: 'metric' as const,
    },
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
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
        query: new Map(),
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(401);
      expect(response.jsonBody).toHaveProperty('error');
    });
  });

  describe('Parameter Validation', () => {
    beforeEach(() => {
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: 'test-user-id', email: 'test@example.com' },
      });
    });

    it('should return 400 when period is missing', async () => {
      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: () => null,
        },
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(400);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'period parameter is required and must be one of: day, week, month',
      });
    });

    it('should return 400 when period is invalid', async () => {
      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'period') return 'year';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(400);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'period parameter is required and must be one of: day, week, month',
      });
    });

    it('should return 400 when date is invalid', async () => {
      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'period') return 'week';
            if (key === 'date') return 'invalid-date';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(400);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'date must be a valid ISO date string',
      });
    });
  });

  describe('Daily Period', () => {
    beforeEach(() => {
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: 'test-user-id', email: 'test@example.com' },
      });
      mockGetUser.mockResolvedValue(sampleUser);
    });

    it('should return analytics for a single day', async () => {
      const singleDaySummary = [sampleDailySummaries[0]];
      mockGetDailySummaries.mockResolvedValue(singleDaySummary);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'period') return 'day';
            if (key === 'date') return '2024-01-15T12:00:00.000Z';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(200);
      const data = (response.jsonBody as { success: boolean; data: unknown }).data as {
        period: string;
        dailySummaries: typeof singleDaySummary;
        totals: { calories: number };
      };
      expect(data.period).toBe('day');
      expect(data.dailySummaries).toHaveLength(1);
    });
  });

  describe('Weekly Period', () => {
    beforeEach(() => {
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: 'test-user-id', email: 'test@example.com' },
      });
      mockGetUser.mockResolvedValue(sampleUser);
    });

    it('should return analytics for a week', async () => {
      mockGetDailySummaries.mockResolvedValue(sampleDailySummaries);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'period') return 'week';
            if (key === 'date') return '2024-01-15T12:00:00.000Z';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(200);
      const data = (response.jsonBody as { success: boolean; data: unknown }).data as {
        period: string;
        dailySummaries: typeof sampleDailySummaries;
      };
      expect(data.period).toBe('week');
    });
  });

  describe('Monthly Period', () => {
    beforeEach(() => {
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: 'test-user-id', email: 'test@example.com' },
      });
      mockGetUser.mockResolvedValue(sampleUser);
    });

    it('should return analytics for a month', async () => {
      mockGetDailySummaries.mockResolvedValue(sampleDailySummaries);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'period') return 'month';
            if (key === 'date') return '2024-01-15T12:00:00.000Z';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(200);
      const data = (response.jsonBody as { success: boolean; data: unknown }).data as {
        period: string;
      };
      expect(data.period).toBe('month');
    });
  });

  describe('Target Comparison', () => {
    beforeEach(() => {
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: 'test-user-id', email: 'test@example.com' },
      });
      mockGetUser.mockResolvedValue(sampleUser);
    });

    it('should calculate target comparison percentages correctly', async () => {
      // Single day with 2100 calories vs 2000 target = 105%
      const singleDaySummary = [{
        date: '2024-01-15',
        totalCalories: 2100,
        totalProtein: 120,
        totalCarbs: 200,
        totalFat: 80,
        mealCount: 3,
        averageMicrobiomeScore: 7.5,
      }];
      mockGetDailySummaries.mockResolvedValue(singleDaySummary);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'period') return 'day';
            if (key === 'date') return '2024-01-15T12:00:00.000Z';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(200);
      const data = (response.jsonBody as { success: boolean; data: unknown }).data as {
        targetComparison: {
          caloriesPercent: number;
          proteinPercent: number;
          carbsPercent: number;
          fatPercent: number;
        };
        targets: {
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
        };
      };
      expect(data.targetComparison.caloriesPercent).toBe(105); // 2100/2000 = 105%
      expect(data.targetComparison.proteinPercent).toBe(120); // 120/100 = 120%
      expect(data.targets).toEqual(sampleUser.targets);
    });

    it('should use default targets when user has no targets', async () => {
      mockGetUser.mockResolvedValue(null);
      mockGetDailySummaries.mockResolvedValue([]);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'period') return 'day';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(200);
      const data = (response.jsonBody as { success: boolean; data: unknown }).data as {
        targets: {
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
        };
      };
      expect(data.targets).toEqual({
        calories: 2000,
        protein: 50,
        carbs: 250,
        fat: 65,
      });
    });
  });

  describe('Trend Calculations', () => {
    beforeEach(() => {
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: 'test-user-id', email: 'test@example.com' },
      });
      mockGetUser.mockResolvedValue(sampleUser);
    });

    it('should calculate positive trends correctly', async () => {
      // Current period: 2000 calories
      const currentSummary = [{
        date: '2024-01-15',
        totalCalories: 2000,
        totalProtein: 100,
        totalCarbs: 200,
        totalFat: 80,
        mealCount: 3,
        averageMicrobiomeScore: 7.5,
      }];
      
      // Previous period: 1000 calories (100% increase)
      const previousSummary = [{
        date: '2024-01-14',
        totalCalories: 1000,
        totalProtein: 50,
        totalCarbs: 100,
        totalFat: 40,
        mealCount: 2,
        averageMicrobiomeScore: 7.0,
      }];

      mockGetDailySummaries
        .mockResolvedValueOnce(currentSummary)
        .mockResolvedValueOnce(previousSummary);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'period') return 'day';
            if (key === 'date') return '2024-01-15T12:00:00.000Z';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(200);
      const data = (response.jsonBody as { success: boolean; data: unknown }).data as {
        trends: {
          caloriesTrend: number;
          proteinTrend: number;
        };
      };
      expect(data.trends.caloriesTrend).toBe(100); // 100% increase
      expect(data.trends.proteinTrend).toBe(100); // 100% increase
    });

    it('should calculate negative trends correctly', async () => {
      // Current period: 1000 calories
      const currentSummary = [{
        date: '2024-01-15',
        totalCalories: 1000,
        totalProtein: 50,
        totalCarbs: 100,
        totalFat: 40,
        mealCount: 2,
        averageMicrobiomeScore: 7.5,
      }];
      
      // Previous period: 2000 calories (50% decrease)
      const previousSummary = [{
        date: '2024-01-14',
        totalCalories: 2000,
        totalProtein: 100,
        totalCarbs: 200,
        totalFat: 80,
        mealCount: 3,
        averageMicrobiomeScore: 7.0,
      }];

      mockGetDailySummaries
        .mockResolvedValueOnce(currentSummary)
        .mockResolvedValueOnce(previousSummary);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'period') return 'day';
            if (key === 'date') return '2024-01-15T12:00:00.000Z';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(200);
      const data = (response.jsonBody as { success: boolean; data: unknown }).data as {
        trends: {
          caloriesTrend: number;
        };
      };
      expect(data.trends.caloriesTrend).toBe(-50); // 50% decrease
    });

    it('should handle zero previous period gracefully', async () => {
      const currentSummary = [{
        date: '2024-01-15',
        totalCalories: 2000,
        totalProtein: 100,
        totalCarbs: 200,
        totalFat: 80,
        mealCount: 3,
        averageMicrobiomeScore: 7.5,
      }];

      mockGetDailySummaries
        .mockResolvedValueOnce(currentSummary)
        .mockResolvedValueOnce([]); // No previous data

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'period') return 'day';
            if (key === 'date') return '2024-01-15T12:00:00.000Z';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(200);
      const data = (response.jsonBody as { success: boolean; data: unknown }).data as {
        trends: {
          caloriesTrend: number;
        };
      };
      expect(data.trends.caloriesTrend).toBe(100); // 100% when previous is 0
    });
  });

  describe('Empty Data Handling', () => {
    beforeEach(() => {
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: 'test-user-id', email: 'test@example.com' },
      });
      mockGetUser.mockResolvedValue(sampleUser);
    });

    it('should handle empty data gracefully', async () => {
      mockGetDailySummaries.mockResolvedValue([]);

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'period') return 'week';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(200);
      const data = (response.jsonBody as { success: boolean; data: unknown }).data as {
        dailySummaries: unknown[];
        totals: {
          calories: number;
          meals: number;
        };
        averages: {
          caloriesPerDay: number;
          microbiomeScore: number;
        };
      };
      expect(data.dailySummaries).toHaveLength(0);
      expect(data.totals.calories).toBe(0);
      expect(data.totals.meals).toBe(0);
      expect(data.averages.caloriesPerDay).toBe(0);
      expect(data.averages.microbiomeScore).toBe(0);
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      mockAuthenticateRequest.mockResolvedValue({
        success: true,
        user: { uid: 'test-user-id', email: 'test@example.com' },
      });
    });

    it('should return 500 when database query fails', async () => {
      mockGetUser.mockResolvedValue(sampleUser);
      mockGetDailySummaries.mockRejectedValue(new Error('Database error'));

      const request = {
        headers: new Map([['authorization', 'Bearer valid-token']]),
        query: {
          get: (key: string) => {
            if (key === 'period') return 'week';
            return null;
          },
        },
      } as unknown as HttpRequest;

      const response = await getAnalyticsHandler(request, mockContext);

      expect(response.status).toBe(500);
      expect(response.jsonBody).toEqual({
        success: false,
        error: 'Failed to retrieve analytics',
      });
    });
  });
});
