import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import type { DailySummary } from '../../types';
import './Charts.css';

interface MicrobiomeChartProps {
  data: DailySummary[];
}

/**
 * Get color based on microbiome score
 * Red: 0-4, Yellow: 4-7, Green: 7-10
 */
function getScoreColor(score: number): string {
  if (score >= 7) return '#4CAF50'; // Green
  if (score >= 4) return '#FFC107'; // Yellow
  return '#F44336'; // Red
}

/**
 * Get gradient ID based on average score
 */
function getGradientId(avgScore: number): string {
  if (avgScore >= 7) return 'colorGreen';
  if (avgScore >= 4) return 'colorYellow';
  return 'colorRed';
}

export const MicrobiomeChart: React.FC<MicrobiomeChartProps> = ({ data }) => {
  // Format data for the chart
  const chartData = data.map((day) => ({
    date: new Date(day.date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
    score: day.averageMicrobiomeScore,
    color: getScoreColor(day.averageMicrobiomeScore),
  }));

  // Calculate average score
  const validScores = data.filter((d) => d.averageMicrobiomeScore > 0);
  const avgScore =
    validScores.length > 0
      ? validScores.reduce((sum, d) => sum + d.averageMicrobiomeScore, 0) / validScores.length
      : 0;

  if (data.length === 0 || validScores.length === 0) {
    return (
      <div className="chart-container">
        <h3 className="chart-title">Microbiome Score Trend</h3>
        <div className="chart-empty">No microbiome data available</div>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <h3 className="chart-title">Microbiome Score Trend</h3>
      <div className="microbiome-summary">
        <span className="microbiome-label">Average Score:</span>
        <span
          className="microbiome-score"
          style={{ color: getScoreColor(avgScore) }}
        >
          {avgScore.toFixed(1)}
        </span>
        <span className="microbiome-rating">
          {avgScore >= 7 ? '🌟 Excellent' : avgScore >= 4 ? '👍 Good' : '⚠️ Needs Improvement'}
        </span>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorGreen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4CAF50" stopOpacity={0.8} />
              <stop offset="95%" stopColor="#4CAF50" stopOpacity={0.1} />
            </linearGradient>
            <linearGradient id="colorYellow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#FFC107" stopOpacity={0.8} />
              <stop offset="95%" stopColor="#FFC107" stopOpacity={0.1} />
            </linearGradient>
            <linearGradient id="colorRed" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F44336" stopOpacity={0.8} />
              <stop offset="95%" stopColor="#F44336" stopOpacity={0.1} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis domain={[0, 10]} tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(value: number) => [value.toFixed(1), 'Score']}
            labelFormatter={(label) => `Date: ${label}`}
          />
          <ReferenceLine y={7} stroke="#4CAF50" strokeDasharray="3 3" label={{ value: 'Good', position: 'right', fontSize: 10 }} />
          <ReferenceLine y={4} stroke="#FFC107" strokeDasharray="3 3" label={{ value: 'Fair', position: 'right', fontSize: 10 }} />
          <Area
            type="monotone"
            dataKey="score"
            stroke={getScoreColor(avgScore)}
            fillOpacity={1}
            fill={`url(#${getGradientId(avgScore)})`}
          />
        </AreaChart>
      </ResponsiveContainer>
      <div className="microbiome-legend">
        <span className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#4CAF50' }}></span>
          Good (7-10)
        </span>
        <span className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#FFC107' }}></span>
          Fair (4-7)
        </span>
        <span className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#F44336' }}></span>
          Poor (0-4)
        </span>
      </div>
    </div>
  );
};

export default MicrobiomeChart;
