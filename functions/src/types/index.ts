// Nutrition types
export interface Macros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface Micros {
  [key: string]: number;
}

export interface Food {
  name: string;
  portion: string;
  macros: Macros;
  micros?: Micros;
  microbiomeScore?: number;
}

export interface Meal {
  _id?: string;
  userId: string;
  timestamp: string;
  imageAnalyzed: boolean;
  foods: Food[];
  totals: Macros;
  overallMicrobiomeScore?: number;
  createdAt: string;
  updatedAt: string;
}

// User types
export interface UserTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface UserPreferences {
  dietaryRestrictions?: string[];
  units: 'metric' | 'imperial';
}

export interface User {
  _id?: string;
  firebaseUid: string;
  email: string;
  displayName?: string;
  targets: UserTargets;
  preferences: UserPreferences;
  createdAt: string;
  updatedAt: string;
}

// Custom food types
export interface CustomFood {
  _id?: string;
  userId: string;
  name: string;
  defaultPortion: string;
  macros: Macros;
  micros?: Micros;
  microbiomeScore?: number;
  createdAt: string;
  updatedAt: string;
}

// Custom food request types
export interface CreateCustomFoodRequest {
  name: string;
  defaultPortion: string;
  macros: Macros;
  micros?: Micros;
  microbiomeScore?: number;
}

export interface UpdateCustomFoodRequest {
  name?: string;
  defaultPortion?: string;
  macros?: Macros;
  micros?: Micros;
  microbiomeScore?: number;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface HealthCheckResponse {
  status: string;
  timestamp: string;
  version: string;
  services: {
    database: string;
    storage: string;
  };
}

// Image Analysis types
export interface AnalyzeImageRequest {
  image: string; // base64 encoded image
}

export interface FoodItem {
  name: string;
  portion: string;
  macros: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  micros: Record<string, number>;
  microbiomeScore: number;
}

export interface AnalyzeImageResponse {
  foods: FoodItem[];
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  overallMicrobiomeScore: number;
}

// Meal Request/Response types
export interface SaveMealRequest {
  foods: FoodItem[];
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  overallMicrobiomeScore: number;
  timestamp?: string; // Optional, defaults to now
}

export interface GetMealsQuery {
  startDate?: string;
  endDate?: string;
}

export interface MacroTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

// Update meal request type
export interface UpdateMealRequest {
  foods?: FoodItem[];
  totals?: MacroTotals;
  overallMicrobiomeScore?: number;
}

// User request types
export interface UpdateUserRequest {
  displayName?: string;
  preferences?: Partial<UserPreferences>;
}

export interface UpdateUserTargetsRequest {
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}

// Analytics types
export interface DailySummary {
  date: string;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  mealCount: number;
  averageMicrobiomeScore: number;
}

export interface AnalyticsResponse {
  period: 'day' | 'week' | 'month';
  startDate: string;
  endDate: string;
  dailySummaries: DailySummary[];
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    meals: number;
  };
  averages: {
    caloriesPerDay: number;
    proteinPerDay: number;
    carbsPerDay: number;
    fatPerDay: number;
    microbiomeScore: number;
  };
  targets: MacroTotals;
  targetComparison: {
    caloriesPercent: number;
    proteinPercent: number;
    carbsPercent: number;
    fatPercent: number;
  };
  trends: {
    caloriesTrend: number;
    proteinTrend: number;
    carbsTrend: number;
    fatTrend: number;
  };
}

export interface GetAnalyticsQuery {
  period: 'day' | 'week' | 'month';
  date?: string;
}

// Activity types
export interface Activity {
  _id?: string;
  userId: string;
  date: string;
  type: 'walking' | 'running' | 'cycling' | 'gym' | 'swimming' | 'other';
  duration: number;
  intensity: 'light' | 'moderate' | 'intense';
  notes?: string;
  createdAt: string;
}

export interface CreateActivityRequest {
  date: string;
  type: 'walking' | 'running' | 'cycling' | 'gym' | 'swimming' | 'other';
  duration: number;
  intensity: 'light' | 'moderate' | 'intense';
  notes?: string;
}

export interface GetActivitiesQuery {
  startDate?: string;
  endDate?: string;
}
