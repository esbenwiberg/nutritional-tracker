import React, { useRef, useState, useCallback, useEffect } from 'react';
import './Camera.css';

export interface CameraProps {
  onCapture: (imageBase64: string) => void;
  onError?: (error: string) => void;
  disabled?: boolean;
}

export type CameraStatus = 'idle' | 'requesting' | 'active' | 'error';

export interface CameraState {
  status: CameraStatus;
  error: string | null;
}

/**
 * Camera component for capturing food photos
 * Handles camera permissions, live preview, and photo capture
 */
export const Camera: React.FC<CameraProps> = ({ onCapture, onError, disabled = false }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [state, setState] = useState<CameraState>({
    status: 'idle',
    error: null,
  });

  /**
   * Stops the camera stream and releases resources
   */
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  /**
   * Starts the camera stream
   */
  const startCamera = useCallback(async () => {
    // Check if we're in a secure context (HTTPS or localhost)
    if (!window.isSecureContext) {
      const errorMsg = 'Camera requires HTTPS. Please access this page via HTTPS or localhost.';
      setState({ status: 'error', error: errorMsg });
      onError?.(errorMsg);
      return;
    }

    // Check if getUserMedia is supported
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const errorMsg = 'Camera is not supported in this browser.';
      setState({ status: 'error', error: errorMsg });
      onError?.(errorMsg);
      return;
    }

    setState({ status: 'requesting', error: null });

    try {
      // Request camera access with preference for back camera (for mobile)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment', // Prefer back camera
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setState({ status: 'active', error: null });
      }
    } catch (error) {
      let errorMsg = 'Failed to access camera.';

      if (error instanceof DOMException) {
        switch (error.name) {
          case 'NotAllowedError':
            errorMsg = 'Camera permission denied. Please allow camera access and try again.';
            break;
          case 'NotFoundError':
            errorMsg = 'No camera found. Please connect a camera and try again.';
            break;
          case 'NotReadableError':
            errorMsg = 'Camera is in use by another application.';
            break;
          case 'OverconstrainedError':
            errorMsg = 'Camera does not meet the required constraints.';
            break;
          case 'SecurityError':
            errorMsg = 'Camera access blocked due to security restrictions.';
            break;
          default:
            errorMsg = `Camera error: ${error.message}`;
        }
      }

      setState({ status: 'error', error: errorMsg });
      onError?.(errorMsg);
    }
  }, [onError]);

  /**
   * Captures a photo from the video stream
   */
  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || state.status !== 'active') {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) {
      const errorMsg = 'Failed to get canvas context.';
      setState((prev) => ({ ...prev, error: errorMsg }));
      onError?.(errorMsg);
      return;
    }

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw the current video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert to base64 JPEG
    const imageBase64 = canvas.toDataURL('image/jpeg', 0.8);

    // Call the onCapture callback with the image
    onCapture(imageBase64);
  }, [state.status, onCapture, onError]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  /**
   * Auto-start camera when component mounts (if not disabled)
   */
  useEffect(() => {
    if (!disabled && state.status === 'idle') {
      startCamera();
    }
  }, [disabled, state.status, startCamera]);

  /**
   * Stop camera when disabled
   */
  useEffect(() => {
    if (disabled && state.status === 'active') {
      stopCamera();
      setState({ status: 'idle', error: null });
    }
  }, [disabled, state.status, stopCamera]);

  return (
    <div className="camera-container" data-testid="camera-container">
      {/* Hidden canvas for capturing photos */}
      <canvas ref={canvasRef} style={{ display: 'none' }} data-testid="camera-canvas" />

      {/* Camera preview */}
      <div className="camera-preview">
        {state.status === 'requesting' && (
          <div className="camera-loading" data-testid="camera-loading">
            <div className="spinner" />
            <p>Requesting camera access...</p>
          </div>
        )}

        {state.status === 'error' && (
          <div className="camera-error" data-testid="camera-error">
            <div className="error-icon">📷</div>
            <p>{state.error}</p>
            <button
              onClick={startCamera}
              className="retry-button"
              data-testid="camera-retry-button"
            >
              Try Again
            </button>
          </div>
        )}

        {state.status === 'active' && (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="camera-video"
              data-testid="camera-video"
            />
            <div className="camera-overlay">
              <div className="camera-frame" />
            </div>
          </>
        )}

        {state.status === 'idle' && !disabled && (
          <div className="camera-idle" data-testid="camera-idle">
            <button
              onClick={startCamera}
              className="start-camera-button"
              data-testid="camera-start-button"
            >
              Start Camera
            </button>
          </div>
        )}
      </div>

      {/* Capture button */}
      {state.status === 'active' && (
        <div className="camera-controls">
          <button
            onClick={capturePhoto}
            className="capture-button"
            disabled={disabled}
            data-testid="camera-capture-button"
            aria-label="Capture photo"
          >
            <span className="capture-icon" />
          </button>
        </div>
      )}
    </div>
  );
};

export default Camera;
