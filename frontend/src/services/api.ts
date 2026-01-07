import type {
  AnalyzeImageRequest,
  AnalyzeImageResponse,
  ApiResponse,
  Meal,
  SaveMealRequest,
  UpdateMealRequest,
  CustomFood,
  CreateCustomFoodRequest,
  UpdateCustomFoodRequest,
  User,
  UpdateUserRequest,
  UpdateUserTargetsRequest,
  AnalyticsResponse,
  Activity,
  CreateActivityRequest,
} from '../types';
import { getIdToken } from './auth';

// API base URL - defaults to local development
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:7071/api';

/**
 * Get authorization headers with the current user's ID token
 */
async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await getIdToken();
  if (!token) {
    throw new ApiError('Not authenticated', 401);
  }
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
}

/**
 * Custom error class for API errors
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public originalError?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Analyzes a food image and returns nutrition data
 * @param base64Image - Base64 encoded image (with or without data URL prefix)
 * @returns Promise with nutrition analysis data
 * @throws ApiError if the request fails
 */
export async function analyzeImage(base64Image: string): Promise<AnalyzeImageResponse> {
  const url = `${API_BASE_URL}/analyze-image`;

  const requestBody: AnalyzeImageRequest = {
    image: base64Image,
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    const data: ApiResponse<AnalyzeImageResponse> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to analyze image',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    // Handle JSON parsing errors
    if (error instanceof SyntaxError) {
      throw new ApiError(
        'Invalid response from server',
        500,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

/**
 * Health check endpoint to verify API connectivity
 * @returns Promise with health status
 */
export async function checkHealth(): Promise<boolean> {
  const url = `${API_BASE_URL}/health`;

  try {
    const response = await fetch(url);
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Converts a File or Blob to base64 string
 * @param file - File or Blob to convert
 * @returns Promise with base64 string (includes data URL prefix)
 */
export function fileToBase64(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert file to base64'));
      }
    };
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Converts a canvas element to base64 string
 * @param canvas - Canvas element to convert
 * @param mimeType - MIME type for the image (default: image/jpeg)
 * @param quality - Quality for JPEG compression (0-1, default: 0.8)
 * @returns Base64 string (includes data URL prefix)
 */
export function canvasToBase64(
  canvas: HTMLCanvasElement,
  mimeType: string = 'image/jpeg',
  quality: number = 0.8
): string {
  return canvas.toDataURL(mimeType, quality);
}

/**
 * Save a meal to the database
 * @param meal - The meal data to save
 * @returns Promise with the saved meal including generated ID
 * @throws ApiError if the request fails
 */
export async function saveMeal(meal: SaveMealRequest): Promise<Meal> {
  const url = `${API_BASE_URL}/meals`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(meal),
    });

    const data: ApiResponse<Meal> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to save meal',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

/**
 * Get meals for the authenticated user within a date range
 * @param startDate - Optional start date (ISO string)
 * @param endDate - Optional end date (ISO string)
 * @returns Promise with array of meals
 * @throws ApiError if the request fails
 */
export async function getMeals(startDate?: string, endDate?: string): Promise<Meal[]> {
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);

  const queryString = params.toString();
  const url = `${API_BASE_URL}/meals${queryString ? `?${queryString}` : ''}`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'GET',
      headers,
    });

    const data: ApiResponse<Meal[]> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to get meals',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

/**
 * Get meals for today
 * @returns Promise with array of today's meals
 */
export async function getTodaysMeals(): Promise<Meal[]> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startDate = today.toISOString();
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const endDate = tomorrow.toISOString();

  return getMeals(startDate, endDate);
}

/**
 * Get a single meal by ID
 * @param id - The meal ID
 * @returns Promise with the meal
 * @throws ApiError if the request fails
 */
export async function getMeal(id: string): Promise<Meal> {
  const url = `${API_BASE_URL}/meals/${id}`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'GET',
      headers,
    });

    const data: ApiResponse<Meal> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to get meal',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

/**
 * Update a meal
 * @param id - The meal ID
 * @param updateData - The data to update
 * @returns Promise with the updated meal
 * @throws ApiError if the request fails
 */
export async function updateMeal(id: string, updateData: UpdateMealRequest): Promise<Meal> {
  const url = `${API_BASE_URL}/meals/${id}`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'PUT',
      headers,
      body: JSON.stringify(updateData),
    });

    const data: ApiResponse<Meal> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to update meal',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

/**
 * Delete a meal
 * @param id - The meal ID
 * @returns Promise that resolves when deleted
 * @throws ApiError if the request fails
 */
export async function deleteMeal(id: string): Promise<void> {
  const url = `${API_BASE_URL}/meals/${id}`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'DELETE',
      headers,
    });

    const data: ApiResponse = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success) {
      throw new ApiError(
        data.error || 'Failed to delete meal',
        response.status
      );
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

// ============================================
// Custom Foods API
// ============================================

/**
 * Get all custom foods for the authenticated user
 * @returns Promise with array of custom foods
 * @throws ApiError if the request fails
 */
export async function getCustomFoods(): Promise<CustomFood[]> {
  const url = `${API_BASE_URL}/custom-foods`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'GET',
      headers,
    });

    const data: ApiResponse<CustomFood[]> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to get custom foods',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

/**
 * Create a new custom food
 * @param foodData - The custom food data
 * @returns Promise with the created custom food
 * @throws ApiError if the request fails
 */
export async function createCustomFood(foodData: CreateCustomFoodRequest): Promise<CustomFood> {
  const url = `${API_BASE_URL}/custom-foods`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(foodData),
    });

    const data: ApiResponse<CustomFood> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to create custom food',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

/**
 * Update a custom food
 * @param id - The custom food ID
 * @param updateData - The data to update
 * @returns Promise with the updated custom food
 * @throws ApiError if the request fails
 */
export async function updateCustomFood(id: string, updateData: UpdateCustomFoodRequest): Promise<CustomFood> {
  const url = `${API_BASE_URL}/custom-foods/${id}`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'PUT',
      headers,
      body: JSON.stringify(updateData),
    });

    const data: ApiResponse<CustomFood> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to update custom food',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

/**
 * Delete a custom food
 * @param id - The custom food ID
 * @returns Promise that resolves when deleted
 * @throws ApiError if the request fails
 */
export async function deleteCustomFood(id: string): Promise<void> {
  const url = `${API_BASE_URL}/custom-foods/${id}`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'DELETE',
      headers,
    });

    const data: ApiResponse = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success) {
      throw new ApiError(
        data.error || 'Failed to delete custom food',
        response.status
      );
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

// ============================================
// User API
// ============================================

/**
 * Get the current user's profile
 * @returns Promise with the user profile
 * @throws ApiError if the request fails
 */
export async function getUser(): Promise<User> {
  const url = `${API_BASE_URL}/user`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'GET',
      headers,
    });

    const data: ApiResponse<User> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to get user profile',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

/**
 * Update the current user's profile
 * @param updateData - The data to update
 * @returns Promise with the updated user profile
 * @throws ApiError if the request fails
 */
export async function updateUser(updateData: UpdateUserRequest): Promise<User> {
  const url = `${API_BASE_URL}/user`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'PUT',
      headers,
      body: JSON.stringify(updateData),
    });

    const data: ApiResponse<User> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to update user profile',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

/**
 * Update the current user's nutrition targets
 * @param targets - The targets to update
 * @returns Promise with the updated user profile
 * @throws ApiError if the request fails
 */
export async function updateUserTargets(targets: UpdateUserTargetsRequest): Promise<User> {
  const url = `${API_BASE_URL}/user/targets`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'PUT',
      headers,
      body: JSON.stringify(targets),
    });

    const data: ApiResponse<User> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to update user targets',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

// ============================================
// Analytics API
// ============================================

/**
 * Get analytics data for a specified period
 * @param period - The period type: 'day', 'week', or 'month'
 * @param date - Optional reference date (ISO string), defaults to today
 * @returns Promise with analytics data
 * @throws ApiError if the request fails
 */
export async function getAnalytics(
  period: 'day' | 'week' | 'month',
  date?: string
): Promise<AnalyticsResponse> {
  const params = new URLSearchParams();
  params.append('period', period);
  if (date) params.append('date', date);

  const url = `${API_BASE_URL}/analytics?${params.toString()}`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'GET',
      headers,
    });

    const data: ApiResponse<AnalyticsResponse> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to get analytics',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

// ============================================
// Activities API
// ============================================

/**
 * Log a new activity
 * @param activityData - The activity data
 * @returns Promise with the created activity
 * @throws ApiError if the request fails
 */
export async function logActivity(activityData: CreateActivityRequest): Promise<Activity> {
  const url = `${API_BASE_URL}/activities`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(activityData),
    });

    const data: ApiResponse<Activity> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to log activity',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

/**
 * Get activities for a date range
 * @param startDate - Optional start date (ISO string)
 * @param endDate - Optional end date (ISO string)
 * @returns Promise with array of activities
 * @throws ApiError if the request fails
 */
export async function getActivities(startDate?: string, endDate?: string): Promise<Activity[]> {
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);

  const queryString = params.toString();
  const url = `${API_BASE_URL}/activities${queryString ? `?${queryString}` : ''}`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'GET',
      headers,
    });

    const data: ApiResponse<Activity[]> = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success || !data.data) {
      throw new ApiError(
        data.error || 'Failed to get activities',
        response.status
      );
    }

    return data.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}

/**
 * Delete an activity
 * @param id - The activity ID
 * @returns Promise that resolves when deleted
 * @throws ApiError if the request fails
 */
export async function deleteActivity(id: string): Promise<void> {
  const url = `${API_BASE_URL}/activities/${id}`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'DELETE',
      headers,
    });

    const data: ApiResponse = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status
      );
    }

    if (!data.success) {
      throw new ApiError(
        data.error || 'Failed to delete activity',
        response.status
      );
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError(
        'Unable to connect to the server. Please check your internet connection.',
        0,
        error
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : 'An unexpected error occurred',
      500,
      error
    );
  }
}
