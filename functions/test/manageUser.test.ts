import { HttpRequest, InvocationContext } from '@azure/functions';
import {
  getUserHandler,
  updateUserHandler,
  updateUserTargetsHandler,
} from '../src/functions/manageUser';

// Mock the auth middleware
jest.mock('../src/middleware/authMiddleware', () => ({
  authenticateRequest: jest.fn(),
}));

// Mock the database service
jest.mock('../src/services/database', () => ({
  getOrCreateUser: jest.fn(),
  updateUser: jest.fn(),
  updateUserTargets: jest.fn(),
}));

import { authenticateRequest } from '../src/middleware/authMiddleware';
import {
  getOrCreateUser,
  updateUser,
  updateUserTargets,
} from '../src/services/database';

const mockAuthenticateRequest = authenticateRequest as jest.MockedFunction<typeof authenticateRequest>;
const mockGetOrCreateUser = getOrCreateUser as jest.MockedFunction<typeof getOrCreateUser>;
const mockUpdateUser = updateUser as jest.MockedFunction<typeof updateUser>;
const mockUpdateUserTargets = updateUserTargets as jest.MockedFunction<typeof updateUserTargets>;

describe('manageUser', () => {
  let mockContext: InvocationContext;

  const mockUser = {
    _id: 'user-id',
    firebaseUid: 'test-user-id',
    email: 'test@example.com',
    displayName: 'Test User',
    targets: {
      calories: 2000,
      protein: 50,
      carbs: 250,
      fat: 65,
    },
    preferences: {
      units: 'metric' as const,
    },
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

  describe('getUser', () => {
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

        const response = await getUserHandler(request, mockContext);

        expect(response.status).toBe(401);
        expect(response.jsonBody).toHaveProperty('error');
      });
    });

    describe('Successful Retrieval', () => {
      beforeEach(() => {
        mockAuthenticateRequest.mockResolvedValue({
          success: true,
          user: { uid: 'test-user-id', email: 'test@example.com', name: 'Test User' },
        });
      });

      it('should return existing user profile', async () => {
        mockGetOrCreateUser.mockResolvedValue(mockUser);

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
        } as unknown as HttpRequest;

        const response = await getUserHandler(request, mockContext);

        expect(response.status).toBe(200);
        expect(response.jsonBody).toEqual({
          success: true,
          data: mockUser,
        });
        expect(mockGetOrCreateUser).toHaveBeenCalledWith('test-user-id', 'test@example.com', 'Test User');
      });

      it('should create user on first access', async () => {
        const newUser = { ...mockUser, displayName: undefined };
        mockGetOrCreateUser.mockResolvedValue(newUser);

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
        } as unknown as HttpRequest;

        const response = await getUserHandler(request, mockContext);

        expect(response.status).toBe(200);
        expect(response.jsonBody).toEqual({
          success: true,
          data: newUser,
        });
      });

      it('should return 500 when database fails', async () => {
        mockGetOrCreateUser.mockRejectedValue(new Error('Database error'));

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
        } as unknown as HttpRequest;

        const response = await getUserHandler(request, mockContext);

        expect(response.status).toBe(500);
        expect(response.jsonBody).toEqual({
          success: false,
          error: 'Failed to get user profile',
        });
      });
    });
  });

  describe('updateUser', () => {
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
          json: jest.fn().mockResolvedValue({ displayName: 'New Name' }),
        } as unknown as HttpRequest;

        const response = await updateUserHandler(request, mockContext);

        expect(response.status).toBe(401);
      });
    });

    describe('Validation', () => {
      beforeEach(() => {
        mockAuthenticateRequest.mockResolvedValue({
          success: true,
          user: { uid: 'test-user-id', email: 'test@example.com', name: 'Test User' },
        });
      });

      it('should return 400 when no fields provided', async () => {
        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({}),
        } as unknown as HttpRequest;

        const response = await updateUserHandler(request, mockContext);

        expect(response.status).toBe(400);
        expect(response.jsonBody?.error).toContain('At least one field');
      });

      it('should return 400 when preferences.units is invalid', async () => {
        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({
            preferences: { units: 'invalid' },
          }),
        } as unknown as HttpRequest;

        const response = await updateUserHandler(request, mockContext);

        expect(response.status).toBe(400);
        expect(response.jsonBody?.error).toContain('units');
      });

      it('should return 400 when dietaryRestrictions is not an array', async () => {
        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({
            preferences: { dietaryRestrictions: 'not-an-array' },
          }),
        } as unknown as HttpRequest;

        const response = await updateUserHandler(request, mockContext);

        expect(response.status).toBe(400);
        expect(response.jsonBody?.error).toContain('dietaryRestrictions');
      });
    });

    describe('Successful Update', () => {
      beforeEach(() => {
        mockAuthenticateRequest.mockResolvedValue({
          success: true,
          user: { uid: 'test-user-id', email: 'test@example.com', name: 'Test User' },
        });
        mockGetOrCreateUser.mockResolvedValue(mockUser);
      });

      it('should update displayName and return 200', async () => {
        const updatedUser = { ...mockUser, displayName: 'New Name' };
        mockUpdateUser.mockResolvedValue(updatedUser);

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({ displayName: 'New Name' }),
        } as unknown as HttpRequest;

        const response = await updateUserHandler(request, mockContext);

        expect(response.status).toBe(200);
        expect(response.jsonBody).toEqual({
          success: true,
          data: updatedUser,
        });
      });

      it('should update preferences and return 200', async () => {
        const updatedUser = {
          ...mockUser,
          preferences: { units: 'imperial' as const, dietaryRestrictions: ['vegetarian'] },
        };
        mockUpdateUser.mockResolvedValue(updatedUser);

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({
            preferences: { units: 'imperial', dietaryRestrictions: ['vegetarian'] },
          }),
        } as unknown as HttpRequest;

        const response = await updateUserHandler(request, mockContext);

        expect(response.status).toBe(200);
        expect(response.jsonBody).toEqual({
          success: true,
          data: updatedUser,
        });
      });

      it('should return 500 when database fails', async () => {
        mockUpdateUser.mockRejectedValue(new Error('Database error'));

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({ displayName: 'New Name' }),
        } as unknown as HttpRequest;

        const response = await updateUserHandler(request, mockContext);

        expect(response.status).toBe(500);
        expect(response.jsonBody).toEqual({
          success: false,
          error: 'Failed to update user profile',
        });
      });
    });
  });

  describe('updateUserTargets', () => {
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
          json: jest.fn().mockResolvedValue({ calories: 2500 }),
        } as unknown as HttpRequest;

        const response = await updateUserTargetsHandler(request, mockContext);

        expect(response.status).toBe(401);
      });
    });

    describe('Validation', () => {
      beforeEach(() => {
        mockAuthenticateRequest.mockResolvedValue({
          success: true,
          user: { uid: 'test-user-id', email: 'test@example.com', name: 'Test User' },
        });
      });

      it('should return 400 when no targets provided', async () => {
        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({}),
        } as unknown as HttpRequest;

        const response = await updateUserTargetsHandler(request, mockContext);

        expect(response.status).toBe(400);
        expect(response.jsonBody?.error).toContain('At least one target');
      });

      it('should return 400 when calories is negative', async () => {
        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({ calories: -100 }),
        } as unknown as HttpRequest;

        const response = await updateUserTargetsHandler(request, mockContext);

        expect(response.status).toBe(400);
        expect(response.jsonBody?.error).toContain('calories');
      });

      it('should return 400 when protein is not a number', async () => {
        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({ protein: 'fifty' }),
        } as unknown as HttpRequest;

        const response = await updateUserTargetsHandler(request, mockContext);

        expect(response.status).toBe(400);
        expect(response.jsonBody?.error).toContain('protein');
      });
    });

    describe('Successful Update', () => {
      beforeEach(() => {
        mockAuthenticateRequest.mockResolvedValue({
          success: true,
          user: { uid: 'test-user-id', email: 'test@example.com', name: 'Test User' },
        });
        mockGetOrCreateUser.mockResolvedValue(mockUser);
      });

      it('should update single target and return 200', async () => {
        const updatedUser = {
          ...mockUser,
          targets: { ...mockUser.targets, calories: 2500 },
        };
        mockUpdateUserTargets.mockResolvedValue(updatedUser);

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({ calories: 2500 }),
        } as unknown as HttpRequest;

        const response = await updateUserTargetsHandler(request, mockContext);

        expect(response.status).toBe(200);
        expect(response.jsonBody).toEqual({
          success: true,
          data: updatedUser,
        });
      });

      it('should update multiple targets and return 200', async () => {
        const updatedUser = {
          ...mockUser,
          targets: { calories: 2500, protein: 100, carbs: 300, fat: 80 },
        };
        mockUpdateUserTargets.mockResolvedValue(updatedUser);

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({
            calories: 2500,
            protein: 100,
            carbs: 300,
            fat: 80,
          }),
        } as unknown as HttpRequest;

        const response = await updateUserTargetsHandler(request, mockContext);

        expect(response.status).toBe(200);
        expect(response.jsonBody).toEqual({
          success: true,
          data: updatedUser,
        });
      });

      it('should return 500 when database fails', async () => {
        mockUpdateUserTargets.mockRejectedValue(new Error('Database error'));

        const request = {
          headers: new Map([['authorization', 'Bearer valid-token']]),
          json: jest.fn().mockResolvedValue({ calories: 2500 }),
        } as unknown as HttpRequest;

        const response = await updateUserTargetsHandler(request, mockContext);

        expect(response.status).toBe(500);
        expect(response.jsonBody).toEqual({
          success: false,
          error: 'Failed to update user targets',
        });
      });
    });
  });
});
