import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { NutritionDisplay } from './NutritionDisplay';
import type { AnalyzeImageResponse } from '../../types';

// Sample mock data
const mockNutritionData: AnalyzeImageResponse = {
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
    {
      name: 'Greek Yogurt',
      portion: '1 cup (245g)',
      macros: {
        calories: 130,
        protein: 17,
        carbs: 8,
        fat: 4,
      },
      micros: {
        calcium: 200,
        vitaminB12: 1.3,
      },
      microbiomeScore: 9,
    },
  ],
  totals: {
    calories: 225,
    protein: 17.5,
    carbs: 33,
    fat: 4.3,
  },
  overallMicrobiomeScore: 8,
};

describe('NutritionDisplay Component', () => {
  describe('Loading State', () => {
    it('should show loading spinner when isLoading is true', () => {
      render(<NutritionDisplay data={null} isLoading={true} />);

      expect(screen.getByTestId('nutrition-loading')).toBeInTheDocument();
      expect(screen.getByText(/analyzing your food/i)).toBeInTheDocument();
    });

    it('should show loading subtext', () => {
      render(<NutritionDisplay data={null} isLoading={true} />);

      expect(screen.getByText(/this may take a few seconds/i)).toBeInTheDocument();
    });
  });

  describe('Error State', () => {
    it('should show error message when error is provided', () => {
      const errorMessage = 'Failed to analyze image';
      render(<NutritionDisplay data={null} error={errorMessage} />);

      expect(screen.getByTestId('nutrition-error')).toBeInTheDocument();
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });

    it('should show retry button when onRetry is provided', () => {
      const mockRetry = vi.fn();
      render(<NutritionDisplay data={null} error="Error" onRetry={mockRetry} />);

      expect(screen.getByTestId('nutrition-retry-button')).toBeInTheDocument();
    });

    it('should call onRetry when retry button is clicked', () => {
      const mockRetry = vi.fn();
      render(<NutritionDisplay data={null} error="Error" onRetry={mockRetry} />);

      fireEvent.click(screen.getByTestId('nutrition-retry-button'));

      expect(mockRetry).toHaveBeenCalledTimes(1);
    });

    it('should not show retry button when onRetry is not provided', () => {
      render(<NutritionDisplay data={null} error="Error" />);

      expect(screen.queryByTestId('nutrition-retry-button')).not.toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('should show empty state when no data is provided', () => {
      render(<NutritionDisplay data={null} />);

      expect(screen.getByTestId('nutrition-empty')).toBeInTheDocument();
      expect(screen.getByText(/take a photo/i)).toBeInTheDocument();
    });
  });

  describe('Data Display', () => {
    it('should render nutrition summary', () => {
      render(<NutritionDisplay data={mockNutritionData} />);

      expect(screen.getByTestId('nutrition-summary')).toBeInTheDocument();
    });

    it('should display total calories', () => {
      render(<NutritionDisplay data={mockNutritionData} />);

      expect(screen.getByTestId('macro-calories')).toBeInTheDocument();
      expect(screen.getByText('225')).toBeInTheDocument();
    });

    it('should display total protein', () => {
      render(<NutritionDisplay data={mockNutritionData} />);

      expect(screen.getByTestId('macro-protein')).toBeInTheDocument();
      expect(screen.getByText('17.5')).toBeInTheDocument();
    });

    it('should display total carbs', () => {
      render(<NutritionDisplay data={mockNutritionData} />);

      expect(screen.getByTestId('macro-carbs')).toBeInTheDocument();
      expect(screen.getByText('33')).toBeInTheDocument();
    });

    it('should display total fat', () => {
      render(<NutritionDisplay data={mockNutritionData} />);

      expect(screen.getByTestId('macro-fat')).toBeInTheDocument();
      expect(screen.getByText('4.3')).toBeInTheDocument();
    });

    it('should display overall microbiome score', () => {
      render(<NutritionDisplay data={mockNutritionData} />);

      expect(screen.getByTestId('microbiome-score')).toBeInTheDocument();
      expect(screen.getByText('8.0/10')).toBeInTheDocument();
    });

    it('should display microbiome score bar', () => {
      render(<NutritionDisplay data={mockNutritionData} />);

      const scoreBar = screen.getByTestId('microbiome-score-bar');
      expect(scoreBar).toBeInTheDocument();
      expect(scoreBar).toHaveStyle({ width: '80%' });
    });
  });

  describe('Food Items', () => {
    it('should display all food items', () => {
      render(<NutritionDisplay data={mockNutritionData} />);

      expect(screen.getByTestId('food-items')).toBeInTheDocument();
      expect(screen.getAllByTestId('food-item-card')).toHaveLength(2);
    });

    it('should display food names', () => {
      render(<NutritionDisplay data={mockNutritionData} />);

      expect(screen.getByText('Apple')).toBeInTheDocument();
      expect(screen.getByText('Greek Yogurt')).toBeInTheDocument();
    });

    it('should display food portions', () => {
      render(<NutritionDisplay data={mockNutritionData} />);

      expect(screen.getByText('1 medium (182g)')).toBeInTheDocument();
      expect(screen.getByText('1 cup (245g)')).toBeInTheDocument();
    });

    it('should display food item count', () => {
      render(<NutritionDisplay data={mockNutritionData} />);

      expect(screen.getByText(/food items \(2\)/i)).toBeInTheDocument();
    });

    it('should display micronutrients for food items', () => {
      render(<NutritionDisplay data={mockNutritionData} />);

      // Check for formatted micronutrient names
      expect(screen.getByText('Fiber')).toBeInTheDocument();
      expect(screen.getByText('Vitamin C')).toBeInTheDocument();
    });

    it('should display individual microbiome scores', () => {
      render(<NutritionDisplay data={mockNutritionData} />);

      expect(screen.getByText('7.0/10')).toBeInTheDocument();
      expect(screen.getByText('9.0/10')).toBeInTheDocument();
    });
  });

  describe('Score Colors', () => {
    it('should show green color for excellent scores (8+)', () => {
      const dataWithHighScore: AnalyzeImageResponse = {
        ...mockNutritionData,
        foods: [], // Empty foods to avoid duplicate scores
        overallMicrobiomeScore: 9,
      };
      render(<NutritionDisplay data={dataWithHighScore} />);

      const scoreValue = screen.getByText('9.0/10');
      expect(scoreValue).toHaveStyle({ color: '#4caf50' });
    });

    it('should show appropriate label for excellent scores', () => {
      const dataWithHighScore: AnalyzeImageResponse = {
        ...mockNutritionData,
        foods: [], // Empty foods to avoid duplicate labels
        overallMicrobiomeScore: 9,
      };
      render(<NutritionDisplay data={dataWithHighScore} />);

      expect(screen.getByText('Excellent for gut health')).toBeInTheDocument();
    });

    it('should show appropriate label for moderate scores', () => {
      const dataWithModerateScore: AnalyzeImageResponse = {
        ...mockNutritionData,
        foods: [], // Empty foods to avoid duplicate labels
        overallMicrobiomeScore: 5,
      };
      render(<NutritionDisplay data={dataWithModerateScore} />);

      expect(screen.getByText('Moderate impact')).toBeInTheDocument();
    });

    it('should show appropriate label for low scores', () => {
      const dataWithLowScore: AnalyzeImageResponse = {
        ...mockNutritionData,
        foods: [], // Empty foods to avoid duplicate labels
        overallMicrobiomeScore: 1,
      };
      render(<NutritionDisplay data={dataWithLowScore} />);

      expect(screen.getByText('Consider healthier options')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty foods array', () => {
      const emptyFoodsData: AnalyzeImageResponse = {
        foods: [],
        totals: { calories: 0, protein: 0, carbs: 0, fat: 0 },
        overallMicrobiomeScore: 5,
      };
      render(<NutritionDisplay data={emptyFoodsData} />);

      expect(screen.getByText(/food items \(0\)/i)).toBeInTheDocument();
      expect(screen.queryAllByTestId('food-item-card')).toHaveLength(0);
    });

    it('should handle food items without micros', () => {
      const dataWithoutMicros: AnalyzeImageResponse = {
        foods: [
          {
            name: 'Test Food',
            portion: '1 serving',
            macros: { calories: 100, protein: 5, carbs: 10, fat: 5 },
            micros: {},
            microbiomeScore: 5,
          },
        ],
        totals: { calories: 100, protein: 5, carbs: 10, fat: 5 },
        overallMicrobiomeScore: 5,
      };
      render(<NutritionDisplay data={dataWithoutMicros} />);

      expect(screen.getByText('Test Food')).toBeInTheDocument();
    });

    it('should format whole numbers without decimals', () => {
      const dataWithWholeNumbers: AnalyzeImageResponse = {
        foods: [],
        totals: { calories: 100, protein: 10, carbs: 20, fat: 5 },
        overallMicrobiomeScore: 5,
      };
      render(<NutritionDisplay data={dataWithWholeNumbers} />);

      expect(screen.getByText('100')).toBeInTheDocument();
      expect(screen.getByText('10')).toBeInTheDocument();
    });
  });
});
