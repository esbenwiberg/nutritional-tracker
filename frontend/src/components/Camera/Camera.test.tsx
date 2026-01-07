import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Camera } from './Camera';

// Mock MediaDevices API
const mockGetUserMedia = vi.fn();

describe('Camera Component', () => {
  const mockOnCapture = vi.fn();
  const mockOnError = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    // Setup secure context
    Object.defineProperty(window, 'isSecureContext', {
      value: true,
      writable: true,
    });

    // Setup mediaDevices mock
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: mockGetUserMedia,
      },
      writable: true,
      configurable: true,
    });

    // Mock canvas context
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      drawImage: vi.fn(),
    })) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    // Mock toDataURL
    HTMLCanvasElement.prototype.toDataURL = vi.fn(() => 'data:image/jpeg;base64,mockImageData');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Initial Rendering', () => {
    it('should render camera container', () => {
      mockGetUserMedia.mockImplementation(() => new Promise(() => {}));
      render(<Camera onCapture={mockOnCapture} />);

      expect(screen.getByTestId('camera-container')).toBeInTheDocument();
    });

    it('should show loading state when requesting camera', async () => {
      // Make getUserMedia hang to show loading state
      mockGetUserMedia.mockImplementation(() => new Promise(() => {}));

      render(<Camera onCapture={mockOnCapture} />);

      await waitFor(() => {
        expect(screen.getByTestId('camera-loading')).toBeInTheDocument();
      });
    });

    it('should not auto-start camera when disabled', () => {
      render(<Camera onCapture={mockOnCapture} disabled />);

      expect(mockGetUserMedia).not.toHaveBeenCalled();
    });
  });

  describe('Camera Permissions', () => {
    it('should show error when camera permission is denied', async () => {
      const permissionError = new DOMException('Permission denied', 'NotAllowedError');
      mockGetUserMedia.mockRejectedValue(permissionError);

      render(<Camera onCapture={mockOnCapture} onError={mockOnError} />);

      await waitFor(() => {
        expect(screen.getByTestId('camera-error')).toBeInTheDocument();
        expect(screen.getByText(/camera permission denied/i)).toBeInTheDocument();
      });

      expect(mockOnError).toHaveBeenCalledWith(
        'Camera permission denied. Please allow camera access and try again.'
      );
    });

    it('should show error when no camera is found', async () => {
      const notFoundError = new DOMException('No camera', 'NotFoundError');
      mockGetUserMedia.mockRejectedValue(notFoundError);

      render(<Camera onCapture={mockOnCapture} onError={mockOnError} />);

      await waitFor(() => {
        expect(screen.getByText(/no camera found/i)).toBeInTheDocument();
      });
    });

    it('should show error when camera is in use', async () => {
      const inUseError = new DOMException('Camera in use', 'NotReadableError');
      mockGetUserMedia.mockRejectedValue(inUseError);

      render(<Camera onCapture={mockOnCapture} onError={mockOnError} />);

      await waitFor(() => {
        expect(screen.getByText(/camera is in use/i)).toBeInTheDocument();
      });
    });

    it('should show error in non-secure context', async () => {
      Object.defineProperty(window, 'isSecureContext', {
        value: false,
        writable: true,
      });

      render(<Camera onCapture={mockOnCapture} onError={mockOnError} />);

      await waitFor(() => {
        expect(screen.getByText(/camera requires https/i)).toBeInTheDocument();
      });
    });

    it('should show error when mediaDevices is not supported', async () => {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: undefined,
        writable: true,
        configurable: true,
      });

      render(<Camera onCapture={mockOnCapture} onError={mockOnError} />);

      await waitFor(() => {
        expect(screen.getByText(/camera is not supported/i)).toBeInTheDocument();
      });
    });
  });

  describe('Camera Active State', () => {
    it('should request back camera by default', async () => {
      mockGetUserMedia.mockImplementation(() => new Promise(() => {}));

      render(<Camera onCapture={mockOnCapture} />);

      await waitFor(() => {
        expect(mockGetUserMedia).toHaveBeenCalledWith(
          expect.objectContaining({
            video: expect.objectContaining({
              facingMode: 'environment',
            }),
          })
        );
      });
    });
  });

  describe('Retry Functionality', () => {
    it('should show retry button on error', async () => {
      const permissionError = new DOMException('Permission denied', 'NotAllowedError');
      mockGetUserMedia.mockRejectedValue(permissionError);

      render(<Camera onCapture={mockOnCapture} />);

      await waitFor(() => {
        expect(screen.getByTestId('camera-retry-button')).toBeInTheDocument();
      });
    });

    it('should retry camera access when retry button is clicked', async () => {
      const permissionError = new DOMException('Permission denied', 'NotAllowedError');
      mockGetUserMedia.mockRejectedValue(permissionError);

      render(<Camera onCapture={mockOnCapture} />);

      await waitFor(() => {
        expect(screen.getByTestId('camera-retry-button')).toBeInTheDocument();
      });

      // Clear the mock to track new calls
      mockGetUserMedia.mockClear();
      mockGetUserMedia.mockImplementation(() => new Promise(() => {}));

      const retryButton = screen.getByTestId('camera-retry-button');
      fireEvent.click(retryButton);

      await waitFor(() => {
        expect(mockGetUserMedia).toHaveBeenCalled();
      });
    });
  });
});
