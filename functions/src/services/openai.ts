import OpenAI from 'openai';
import { AnalyzeImageResponse, FoodItem } from '../types';

// Initialize OpenAI client lazily to avoid errors during testing
let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || 'dummy-key-for-init',
    });
  }
  return openaiClient;
}

const FOOD_ANALYSIS_PROMPT = `You are a nutrition analysis expert. Analyze the food image provided and return detailed nutritional information.

For each food item visible in the image:
1. Identify the food item
2. Estimate the portion size based on visual cues (use standard serving sizes as reference)
3. Provide macronutrient breakdown (calories, protein, carbs, fat)
4. Provide key micronutrients (fiber, vitamin C, iron, calcium, potassium, etc.)
5. Assess microbiome health score (1-10) based on:
   - Fiber content (higher = better)
   - Presence of fermented foods (probiotics)
   - Food diversity
   - Prebiotic content
   - Processed food level (less processed = better)

Return your analysis as a JSON object with this exact structure:
{
  "foods": [
    {
      "name": "Food name",
      "portion": "Estimated portion (e.g., '1 cup', '150g', '1 medium')",
      "macros": {
        "calories": number,
        "protein": number (grams),
        "carbs": number (grams),
        "fat": number (grams)
      },
      "micros": {
        "fiber": number (grams),
        "vitaminC": number (mg),
        "iron": number (mg),
        "calcium": number (mg),
        "potassium": number (mg)
      },
      "microbiomeScore": number (1-10)
    }
  ],
  "totals": {
    "calories": number,
    "protein": number,
    "carbs": number,
    "fat": number
  },
  "overallMicrobiomeScore": number (1-10, weighted average based on portion sizes)
}

Important:
- Be as accurate as possible with portion estimation
- Use standard nutritional databases as reference
- If you cannot identify a food item clearly, make your best estimate and note uncertainty in the name
- Round all numbers to 1 decimal place
- Return ONLY the JSON object, no additional text`;

export interface OpenAIAnalysisResult {
  success: boolean;
  data?: AnalyzeImageResponse;
  error?: string;
}

/**
 * Analyzes a food image using OpenAI Vision API and returns structured nutrition data
 * @param base64Image - Base64 encoded image string (with or without data URL prefix)
 * @returns Promise with analysis result containing nutrition data or error
 */
export async function analyzeFoodImage(base64Image: string): Promise<OpenAIAnalysisResult> {
  try {
    // Ensure the image has the proper data URL format
    const imageUrl = base64Image.startsWith('data:')
      ? base64Image
      : `data:image/jpeg;base64,${base64Image}`;

    const openai = getOpenAIClient();
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: FOOD_ANALYSIS_PROMPT,
            },
            {
              type: 'image_url',
              image_url: {
                url: imageUrl,
                detail: 'high',
              },
            },
          ],
        },
      ],
      max_tokens: 2000,
      temperature: 0.3, // Lower temperature for more consistent results
    });

    const content = response.choices[0]?.message?.content;

    if (!content) {
      return {
        success: false,
        error: 'No response content from OpenAI',
      };
    }

    // Parse the JSON response
    const parsedData = parseNutritionResponse(content);

    if (!parsedData) {
      return {
        success: false,
        error: 'Failed to parse nutrition data from response',
      };
    }

    return {
      success: true,
      data: parsedData,
    };
  } catch (error) {
    console.error('OpenAI API error:', error);

    if (error instanceof OpenAI.APIError) {
      if (error.status === 401) {
        return {
          success: false,
          error: 'Invalid OpenAI API key',
        };
      }
      if (error.status === 429) {
        return {
          success: false,
          error: 'Rate limit exceeded. Please try again later.',
        };
      }
      return {
        success: false,
        error: `OpenAI API error: ${error.message}`,
      };
    }

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Parses the OpenAI response content into structured nutrition data
 * @param content - Raw response content from OpenAI
 * @returns Parsed AnalyzeImageResponse or null if parsing fails
 */
export function parseNutritionResponse(content: string): AnalyzeImageResponse | null {
  try {
    // Try to extract JSON from the response (in case there's extra text)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('No JSON found in response');
      return null;
    }

    const parsed = JSON.parse(jsonMatch[0]);

    // Validate the structure
    if (!parsed.foods || !Array.isArray(parsed.foods)) {
      console.error('Invalid response structure: missing foods array');
      return null;
    }

    // Validate and normalize each food item
    const foods: FoodItem[] = parsed.foods.map((food: Record<string, unknown>) => ({
      name: String(food.name || 'Unknown food'),
      portion: String(food.portion || 'Unknown portion'),
      macros: {
        calories: Number((food.macros as Record<string, unknown>)?.calories) || 0,
        protein: Number((food.macros as Record<string, unknown>)?.protein) || 0,
        carbs: Number((food.macros as Record<string, unknown>)?.carbs) || 0,
        fat: Number((food.macros as Record<string, unknown>)?.fat) || 0,
      },
      micros: normalizeMicros(food.micros as Record<string, unknown>),
      microbiomeScore: Math.min(10, Math.max(1, Number(food.microbiomeScore) || 5)),
    }));

    // Calculate totals if not provided or validate existing totals
    const totals = parsed.totals || calculateTotals(foods);

    // Calculate overall microbiome score if not provided
    const overallMicrobiomeScore =
      parsed.overallMicrobiomeScore || calculateOverallMicrobiomeScore(foods);

    return {
      foods,
      totals: {
        calories: Number(totals.calories) || 0,
        protein: Number(totals.protein) || 0,
        carbs: Number(totals.carbs) || 0,
        fat: Number(totals.fat) || 0,
      },
      overallMicrobiomeScore: Math.min(10, Math.max(1, Number(overallMicrobiomeScore) || 5)),
    };
  } catch (error) {
    console.error('Error parsing nutrition response:', error);
    return null;
  }
}

/**
 * Normalizes micronutrient data to ensure consistent structure
 */
function normalizeMicros(micros: Record<string, unknown> | undefined): Record<string, number> {
  if (!micros || typeof micros !== 'object') {
    return {};
  }

  const normalized: Record<string, number> = {};
  for (const [key, value] of Object.entries(micros)) {
    normalized[key] = Number(value) || 0;
  }
  return normalized;
}

/**
 * Calculates total macros from food items
 */
function calculateTotals(foods: FoodItem[]): { calories: number; protein: number; carbs: number; fat: number } {
  return foods.reduce(
    (acc, food) => ({
      calories: acc.calories + food.macros.calories,
      protein: acc.protein + food.macros.protein,
      carbs: acc.carbs + food.macros.carbs,
      fat: acc.fat + food.macros.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

/**
 * Calculates weighted average microbiome score based on calorie contribution
 */
function calculateOverallMicrobiomeScore(foods: FoodItem[]): number {
  if (foods.length === 0) return 5;

  const totalCalories = foods.reduce((sum, food) => sum + food.macros.calories, 0);

  if (totalCalories === 0) {
    // Simple average if no calories
    return foods.reduce((sum, food) => sum + food.microbiomeScore, 0) / foods.length;
  }

  // Weighted average by calories
  const weightedSum = foods.reduce(
    (sum, food) => sum + food.microbiomeScore * food.macros.calories,
    0
  );

  return Math.round((weightedSum / totalCalories) * 10) / 10;
}

export { getOpenAIClient };
