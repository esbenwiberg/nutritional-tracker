import React from 'react';
import './Skeleton.css';

type SkeletonVariant = 'text' | 'card' | 'chart' | 'circle' | 'rectangle';

interface SkeletonProps {
  variant?: SkeletonVariant;
  width?: string | number;
  height?: string | number;
  count?: number;
  className?: string;
}

const Skeleton: React.FC<SkeletonProps> = ({
  variant = 'text',
  width,
  height,
  count = 1,
  className = '',
}) => {
  const getStyle = (): React.CSSProperties => {
    const style: React.CSSProperties = {};
    
    if (width) {
      style.width = typeof width === 'number' ? `${width}px` : width;
    }
    if (height) {
      style.height = typeof height === 'number' ? `${height}px` : height;
    }
    
    return style;
  };

  const renderSkeleton = () => {
    switch (variant) {
      case 'card':
        return (
          <div className={`skeleton skeleton-card ${className}`} style={getStyle()}>
            <div className="skeleton-card-image skeleton-pulse" />
            <div className="skeleton-card-content">
              <div className="skeleton-text skeleton-pulse" style={{ width: '80%' }} />
              <div className="skeleton-text skeleton-pulse" style={{ width: '60%' }} />
              <div className="skeleton-text skeleton-pulse" style={{ width: '40%' }} />
            </div>
          </div>
        );
      
      case 'chart':
        return (
          <div className={`skeleton skeleton-chart ${className}`} style={getStyle()}>
            <div className="skeleton-chart-bars">
              {[...Array(7)].map((_, i) => (
                <div
                  key={i}
                  className="skeleton-chart-bar skeleton-pulse"
                  style={{ height: `${30 + Math.random() * 50}%` }}
                />
              ))}
            </div>
          </div>
        );
      
      case 'circle':
        return (
          <div
            className={`skeleton skeleton-circle skeleton-pulse ${className}`}
            style={getStyle()}
          />
        );
      
      case 'rectangle':
        return (
          <div
            className={`skeleton skeleton-rectangle skeleton-pulse ${className}`}
            style={getStyle()}
          />
        );
      
      case 'text':
      default:
        return (
          <div
            className={`skeleton skeleton-text skeleton-pulse ${className}`}
            style={getStyle()}
          />
        );
    }
  };

  if (count > 1) {
    return (
      <>
        {[...Array(count)].map((_, index) => (
          <React.Fragment key={index}>{renderSkeleton()}</React.Fragment>
        ))}
      </>
    );
  }

  return renderSkeleton();
};

// Pre-built skeleton layouts for common use cases
export const MealCardSkeleton: React.FC = () => (
  <div className="skeleton-meal-card">
    <div className="skeleton-meal-image skeleton-pulse" />
    <div className="skeleton-meal-content">
      <div className="skeleton-text skeleton-pulse" style={{ width: '70%', height: '20px' }} />
      <div className="skeleton-text skeleton-pulse" style={{ width: '50%', height: '16px' }} />
      <div className="skeleton-meal-macros">
        <div className="skeleton-text skeleton-pulse" style={{ width: '60px', height: '14px' }} />
        <div className="skeleton-text skeleton-pulse" style={{ width: '60px', height: '14px' }} />
        <div className="skeleton-text skeleton-pulse" style={{ width: '60px', height: '14px' }} />
      </div>
    </div>
  </div>
);

export const ChartSkeleton: React.FC<{ height?: number }> = ({ height = 200 }) => (
  <div className="skeleton-chart-container" style={{ height }}>
    <div className="skeleton-chart-title skeleton-pulse" />
    <div className="skeleton-chart-area skeleton-pulse" />
  </div>
);

export const SettingsSkeleton: React.FC = () => (
  <div className="skeleton-settings">
    <div className="skeleton-settings-section">
      <div className="skeleton-text skeleton-pulse" style={{ width: '120px', height: '24px', marginBottom: '16px' }} />
      <div className="skeleton-settings-row">
        <div className="skeleton-text skeleton-pulse" style={{ width: '100px', height: '16px' }} />
        <div className="skeleton-text skeleton-pulse" style={{ width: '200px', height: '40px' }} />
      </div>
      <div className="skeleton-settings-row">
        <div className="skeleton-text skeleton-pulse" style={{ width: '80px', height: '16px' }} />
        <div className="skeleton-text skeleton-pulse" style={{ width: '200px', height: '40px' }} />
      </div>
    </div>
  </div>
);

export const AnalyticsSkeleton: React.FC = () => (
  <div className="skeleton-analytics">
    <div className="skeleton-analytics-summary">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="skeleton-summary-card">
          <div className="skeleton-text skeleton-pulse" style={{ width: '60%', height: '14px' }} />
          <div className="skeleton-text skeleton-pulse" style={{ width: '80%', height: '28px' }} />
        </div>
      ))}
    </div>
    <ChartSkeleton height={250} />
    <ChartSkeleton height={200} />
  </div>
);

export default Skeleton;
