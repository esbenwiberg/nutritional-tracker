import React from 'react';
import './LoadingSpinner.css';

interface LoadingSpinnerProps {
  size?: 'small' | 'medium' | 'large';
  text?: string;
  fullScreen?: boolean;
  overlay?: boolean;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'medium',
  text,
  fullScreen = false,
  overlay = false,
}) => {
  const spinner = (
    <div className={`loading-spinner-container ${fullScreen ? 'full-screen' : ''} ${overlay ? 'overlay' : ''}`}>
      <div className={`loading-spinner spinner-${size}`}>
        <div className="spinner-ring"></div>
        <div className="spinner-ring"></div>
        <div className="spinner-ring"></div>
      </div>
      {text && <p className="loading-text">{text}</p>}
    </div>
  );

  return spinner;
};

// Simple inline spinner for buttons or small areas
export const InlineSpinner: React.FC<{ size?: number; color?: string }> = ({
  size = 16,
  color = 'currentColor',
}) => (
  <svg
    className="inline-spinner"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle
      className="inline-spinner-circle"
      cx="12"
      cy="12"
      r="10"
      fill="none"
      stroke={color}
      strokeWidth="3"
    />
  </svg>
);

export default LoadingSpinner;
