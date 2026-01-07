import { HttpRequest, InvocationContext } from '@azure/functions';
import {
  createCustomFoodHandler,
  getCustomFoodsHandler,
  updateCustomFoodHandler,
  deleteCustomFoodHandler,
} from '../src/functions/manageCustomFoods';

// Mock the auth middleware
jest.mock('../src/middleware/authMiddleware', () => ({
  authenticateRequest: jest.fn(),
}));

// Mock the database service
jest.mock('../src/services/database', () => ({
  createCustomFood: jest.fn(),
  getCustomFoods: jest.fn(),
  getCustomFoodById: jest.fn(),
  updateCustomFood: jest.fn(),
  deleteCustomFood: jest.fn(),
}));

import { authenticateRequest } from '../src/middleware/authMiddleware';
import {
  createCustomFood,
  getCustomFoods,
  getCustomFoodById,
  updateCustomFood,
  deleteCustomFood,
} from '../src/services/database';

const mockAuthenticateRequest = authenticateRequest as jest.MockedFunction<typeof authenticateRequest>;
const mockCreateCustomFood = createCustomFood as jest.MockedFunction<typeof createCustomFood>;
const mockGetCustomFoods = getCustomFoods as jest.MockedFunction<typeof getCustomFoods>;
const mockGetCustomFoodById = getCustomFoodById as jest.MockedFunction<typeof getCustomFoodById>;
const mockUpdateCustomFood = updateCustomFood as jest.MockedFunction<typeof updateCustomFood>;
const mockDeleteCustomFood = deleteCustomFood as jest.MockedFunction<typeof deleteCustomFood>;

describe('manageCustomFoods', () => {
  let mockContext: InvocationContext;

  const validCustomFoodData = {
    name: 'Homemade Granola',
    defaultPortion: '100g',
    macros: {
      calories: 450,
      protein: 10,
      carbs: 60,
      fat: 20,
    },
    micros: {
      fiber: 8,
      iron: 3,
    },
    microbiomeScore: 8,
  };

  const savedCustomFood = {
    _id: 'custom-food-id',
    userId: 'test-user-id',
    ...validCustomFoodData,
    createdAt: '2024-01-15T12:00:00.000Z',
    updatedAt: '2024-01-15T12:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockContext = {
      log: jest.fn(),
      error: jest.fn(),
    } as unknown as InvocationContext;
  });

  describe('createCustomFood', () => {
    describe('Authentication', () => {
      it('should return 401 when not authenticated', async () => {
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
          json: jest.fn().mockResolvedValue(validCustomFoodData),
        } as unknown as HttpRequest;

        const response = await createCustomFoodHandler(request, mockContext);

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

      it('should return 400 when name is missing', async () => {
        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({
            defaultPortion: '100g',
            macros: validCustomFoodData.macros,
          }),
        } as unknown as HttpRequest;

        const response = await createCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(400);
        expect(response.jsonBody?.error).toContain('name');
      });

      it('should return 400 when defaultPortion is missing', async () => {
        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({
            name: 'Test Food',
            macros: validCustomFoodData.macros,
          }),
        } as unknown as HttpRequest;

        const response = await createCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(400);
        expect(response.jsonBody?.error).toContain('defaultPortion');
      });

      it('should return 400 when macros is missing', async () => {
        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({
            name: 'Test Food',
            defaultPortion: '100g',
          }),
        } as unknown as HttpRequest;

        const response = await createCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(400);
        expect(response.jsonBody?.error).toContain('macros');
      });

      it('should return 400 when macros has invalid values', async () => {
        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({
            name: 'Test Food',
            defaultPortion: '100g',
            macros: {
              calories: -100, // Invalid negative value
              protein: 10,
              carbs: 20,
              fat: 5,
            },
          }),
        } as unknown as HttpRequest;

        const response = await createCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(400);
        expect(response.jsonBody?.error).toContain('calories');
      });
    });

    describe('Successful Creation', () => {
      beforeEach(() => {
        mockAuthenticateRequest.mockResolvedValue({
          success: true,
          user: { uid: 'test-user-id', email: 'test@example.com' },
        });
      });

      it('should create custom food and return 201', async () => {
        mockCreateCustomFood.mockResolvedValue(savedCustomFood);

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue(validCustomFoodData),
        } as unknown as HttpRequest;

        const response = await createCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(201);
        expect(response.jsonBody).toEqual({
          success: true,
          data: savedCustomFood,
        });
        expect(mockCreateCustomFood).toHaveBeenCalledWith('test-user-id', expect.objectContaining({
          name: validCustomFoodData.name,
          defaultPortion: validCustomFoodData.defaultPortion,
          macros: validCustomFoodData.macros,
        }));
      });

      it('should return 500 when database fails', async () => {
        mockCreateCustomFood.mockRejectedValue(new Error('Database error'));

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue(validCustomFoodData),
        } as unknown as HttpRequest;

        const response = await createCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(500);
        expect(response.jsonBody).toEqual({
          success: false,
          error: 'Failed to create custom food',
        });
      });
    });
  });

  describe('getCustomFoods', () => {
    describe('Authentication', () => {
      it('should return 401 when not authenticated', async () => {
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
        } as unknown as HttpRequest;

        const response = await getCustomFoodsHandler(request, mockContext);

        expect(response.status).toBe(401);
      });
    });

    describe('Successful Retrieval', () => {
      beforeEach(() => {
        mockAuthenticateRequest.mockResolvedValue({
          success: true,
          user: { uid: 'test-user-id', email: 'test@example.com' },
        });
      });

      it('should return list of custom foods', async () => {
        const customFoods = [savedCustomFood];
        mockGetCustomFoods.mockResolvedValue(customFoods);

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
        } as unknown as HttpRequest;

        const response = await getCustomFoodsHandler(request, mockContext);

        expect(response.status).toBe(200);
        expect(response.jsonBody).toEqual({
          success: true,
          data: customFoods,
        });
      });

      it('should return empty array when no custom foods exist', async () => {
        mockGetCustomFoods.mockResolvedValue([]);

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
        } as unknown as HttpRequest;

        const response = await getCustomFoodsHandler(request, mockContext);

        expect(response.status).toBe(200);
        expect(response.jsonBody).toEqual({
          success: true,
          data: [],
        });
      });
    });
  });

  describe('updateCustomFood', () => {
    describe('Authentication', () => {
      it('should return 401 when not authenticated', async () => {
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
          params: { id: 'custom-food-id' },
          json: jest.fn().mockResolvedValue({ name: 'Updated Name' }),
        } as unknown as HttpRequest;

        const response = await updateCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(401);
      });
    });

    describe('Validation', () => {
      beforeEach(() => {
        mockAuthenticateRequest.mockResolvedValue({
          success: true,
          user: { uid: 'test-user-id', email: 'test@example.com' },
        });
      });

      it('should return 400 when no fields provided', async () => {
        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          params: { id: 'custom-food-id' },
          json: jest.fn().mockResolvedValue({}),
        } as unknown as HttpRequest;

        const response = await updateCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(400);
        expect(response.jsonBody?.error).toContain('At least one field');
      });

      it('should return 400 when food ID is missing', async () => {
        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          params: {},
          json: jest.fn().mockResolvedValue({ name: 'Updated Name' }),
        } as unknown as HttpRequest;

        const response = await updateCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(400);
        expect(response.jsonBody?.error).toContain('Food ID');
      });
    });

    describe('Successful Update', () => {
      beforeEach(() => {
        mockAuthenticateRequest.mockResolvedValue({
          success: true,
          user: { uid: 'test-user-id', email: 'test@example.com' },
        });
      });

      it('should update custom food and return 200', async () => {
        const updatedFood = { ...savedCustomFood, name: 'Updated Granola' };
        mockGetCustomFoodById.mockResolvedValue(savedCustomFood);
        mockUpdateCustomFood.mockResolvedValue(updatedFood);

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          params: { id: 'custom-food-id' },
          json: jest.fn().mockResolvedValue({ name: 'Updated Granola' }),
        } as unknown as HttpRequest;

        const response = await updateCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(200);
        expect(response.jsonBody).toEqual({
          success: true,
          data: updatedFood,
        });
      });

      it('should return 404 when custom food not found', async () => {
        mockGetCustomFoodById.mockResolvedValue(null);

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          params: { id: 'non-existent-id' },
          json: jest.fn().mockResolvedValue({ name: 'Updated Name' }),
        } as unknown as HttpRequest;

        const response = await updateCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(404);
        expect(response.jsonBody).toEqual({
          success: false,
          error: 'Custom food not found',
        });
      });
    });
  });

  describe('deleteCustomFood', () => {
    describe('Authentication', () => {
      it('should return 401 when not authenticated', async () => {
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
          params: { id: 'custom-food-id' },
        } as unknown as HttpRequest;

        const response = await deleteCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(401);
      });
    });

    describe('Successful Deletion', () => {
      beforeEach(() => {
        mockAuthenticateRequest.mockResolvedValue({
          success: true,
          user: { uid: 'test-user-id', email: 'test@example.com' },
        });
      });

      it('should delete custom food and return 200', async () => {
        mockGetCustomFoodById.mockResolvedValue(savedCustomFood);
        mockDeleteCustomFood.mockResolvedValue(true);

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          params: { id: 'custom-food-id' },
        } as unknown as HttpRequest;

        const response = await deleteCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(200);
        expect(response.jsonBody).toEqual({
          success: true,
          message: 'Custom food deleted successfully',
        });
      });

      it('should return 404 when custom food not found', async () => {
        mockGetCustomFoodById.mockResolvedValue(null);

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          params: { id: 'non-existent-id' },
        } as unknown as HttpRequest;

        const response = await deleteCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(404);
        expect(response.jsonBody).toEqual({
          success: false,
          error: 'Custom food not found',
        });
      });

      it('should return 400 when food ID is missing', async () => {
        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          params: {},
        } as unknown as HttpRequest;

        const response = await deleteCustomFoodHandler(request, mockContext);

        expect(response.status).toBe(400);
        expect(response.jsonBody?.error).toContain('Food ID');
      });
    });
  });
});
