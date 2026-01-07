import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import type { DailySummary } from '../../types';
import './Charts.css';

interface TrendChartProps {
  data: DailySummary[];
  targets?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  showMetrics?: ('calories' | 'protein' | 'carbs' | 'fat')[];
}

const COLORS = {
  calories: '#FF5722',
  protein: '#4CAF50',
  carbs: '#2196F3',
  fat: '#FF9800',
};

const METRIC_LABELS = {
  calories: 'Calories',
  protein: 'Protein (g)',
  carbs: 'Carbs (g)',
  fat: 'Fat (g)',
};

export const TrendChart: React.FC<TrendChartProps> = ({
  data,
  targets,
  showMetrics = ['calories'],
}) => {
  // Format data for the chart
  const chartData = data.map((day) => ({
    date: new Date(day.date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
    calories: day.totalCalories,
    protein: day.totalProtein,
    carbs: day.totalCarbs,
    fat: day.totalFat,
  }));

  // Determine Y-axis domain based on shown metrics
  const getYAxisDomain = () => {
    if (showMetrics.includes('calories')) {
      const maxCalories = Math.max(...data.map((d) => d.totalCalories), targets?.calories || 0);
      return [0, Math.ceil(maxCalories * 1.1)];
    }
    const maxMacro = Math.max(
      ...data.flatMap((d) => [
        showMetrics.includes('protein') ? d.totalProtein : 0,
        showMetrics.includes('carbs') ? d.totalCarbs : 0,
        showMetrics.includes('fat') ? d.totalFat : 0,
      ]),
      targets?.protein || 0,
      targets?.carbs || 0,
      targets?.fat || 0
    );
    return [0, Math.ceil(maxMacro * 1.1)];
  };

  if (data.length === 0) {
    return (
      <div className="chart-container">
        <h3 className="chart-title">Nutrition Trends</h3>
        <div className="chart-empty">No data available for this period</div>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <h3 className="chart-title">Nutrition Trends</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis domain={getYAxisDomain()} tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(value: number, name: string) => [
              name === 'calories' ? `${value} kcal` : `${value}g`,
              METRIC_LABELS[name as keyof typeof METRIC_LABELS],
            ]}
          />
          <Legend />

          {showMetrics.map((metric) => (
            <Line
              key={metric}
              type="monotone"
              dataKey={metric}
              name={METRIC_LABELS[metric]}
              stroke={COLORS[metric]}
              strokeWidth={2}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
          ))}

          {/* Target reference lines */}
          {targets && showMetrics.includes('calories') && (
            <ReferenceLine
              y={targets.calories}
              stroke={COLORS.calories}
              strokeDasharray="5 5"
              label={{ value: 'Target', position: 'right', fontSize: 10 }}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TrendChart;
