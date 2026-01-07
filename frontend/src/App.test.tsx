import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

// Mock the Camera component to avoid MediaDevices issues in tests
vi.mock('./components/Camera', () => ({
  Camera: ({ onCapture, onError }: { onCapture: (img: string) => void; onError?: (err: string) => void }) => (
    <div data-testid="mock-camera">
      <button onClick={() => onCapture('mock-base64-image')} data-testid="mock-capture">
        Capture
      </button>
      <button onClick={() => onError?.('Mock error')} data-testid="mock-error">
        Trigger Error
      </button>
    </div>
  ),
  default: ({ onCapture, onError }: { onCapture: (img: string) => void; onError?: (err: string) => void }) => (
    <div data-testid="mock-camera">
      <button onClick={() => onCapture('mock-base64-image')} data-testid="mock-capture">
        Capture
      </button>
      <button onClick={() => onError?.('Mock error')} data-testid="mock-error">
        Trigger Error
      </button>
    </div>
  ),
}));

// Mock the API service
vi.mock('./services/api', () => ({
  analyzeImage: vi.fn(),
  ApiError: class ApiError extends Error {
    constructor(message: string, public statusCode: number) {
      super(message);
    }
  },
}));

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the app title', () => {
    render(<App />);
    expect(screen.getByText('🥗 Nutrition Tracker')).toBeInTheDocument();
  });

  it('renders the subtitle', () => {
    render(<App />);
    expect(screen.getByText('AI-powered food analysis')).toBeInTheDocument();
  });

  it('shows the camera section initially', () => {
    render(<App />);
    expect(screen.getByTestId('camera-section')).toBeInTheDocument();
  });

  it('shows camera hint text', () => {
    render(<App />);
    expect(
      screen.getByText('Position your food in the frame and tap the capture button')
    ).toBeInTheDocument();
  });

  it('shows the footer with backend URL', () => {
    render(<App />);
    expect(screen.getByText(/Backend:/)).toBeInTheDocument();
  });
});
