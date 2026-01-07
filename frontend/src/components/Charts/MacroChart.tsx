import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import './Charts.css';

interface MacroChartProps {
  actual: {
    protein: number;
    carbs: number;
    fat: number;
  };
  targets?: {
    protein: number;
    carbs: number;
    fat: number;
  };
  variant?: 'pie' | 'bar';
}

const COLORS = {
  protein: '#4CAF50',
  carbs: '#2196F3',
  fat: '#FF9800',
};

export const MacroChart: React.FC<MacroChartProps> = ({
  actual,
  targets,
  variant = 'pie',
}) => {
  const pieData = [
    { name: 'Protein', value: actual.protein, color: COLORS.protein },
    { name: 'Carbs', value: actual.carbs, color: COLORS.carbs },
    { name: 'Fat', value: actual.fat, color: COLORS.fat },
  ];

  const barData = [
    {
      name: 'Protein',
      actual: actual.protein,
      target: targets?.protein || 0,
      fill: COLORS.protein,
    },
    {
      name: 'Carbs',
      actual: actual.carbs,
      target: targets?.carbs || 0,
      fill: COLORS.carbs,
    },
    {
      name: 'Fat',
      actual: actual.fat,
      target: targets?.fat || 0,
      fill: COLORS.fat,
    },
  ];

  if (variant === 'pie') {
    return (
      <div className="chart-container">
        <h3 className="chart-title">Macro Distribution</h3>
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={5}
              dataKey="value"
              label={({ name, value }) => `${name}: ${value}g`}
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number) => [`${value}g`, '']}
            />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <h3 className="chart-title">Macros vs Targets</h3>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={barData} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" unit="g" />
          <YAxis type="category" dataKey="name" width={60} />
          <Tooltip
            formatter={(value: number, name: string) => [
              `${value}g`,
              name === 'actual' ? 'Actual' : 'Target',
            ]}
          />
          <Legend />
          <Bar dataKey="actual" name="Actual" fill="#4CAF50" />
          {targets && <Bar dataKey="target" name="Target" fill="#E0E0E0" />}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MacroChart;
