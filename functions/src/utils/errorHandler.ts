import { HttpResponseInit } from '@azure/functions';

// Error codes for consistent error identification
export enum ErrorCode {
  // Validation errors
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_INPUT = 'INVALID_INPUT',
  MISSING_FIELD = 'MISSING_FIELD',
  
  // Authentication errors
  AUTH_ERROR = 'AUTH_ERROR',
  UNAUTHORIZED = 'UNAUTHORIZED',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  INVALID_TOKEN = 'INVALID_TOKEN',
  
  // Resource errors
  NOT_FOUND = 'NOT_FOUND',
  ALREADY_EXISTS = 'ALREADY_EXISTS',
  
  // Server errors
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
  EXTERNAL_SERVICE_ERROR = 'EXTERNAL_SERVICE_ERROR',
  
  // Rate limiting
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
}

// Custom error classes
export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    code: ErrorCode = ErrorCode.INTERNAL_ERROR,
    statusCode: number = 500,
    isOperational: boolean = true
  ) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    
    // Maintains proper stack trace for where our error was thrown
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, code: ErrorCode = ErrorCode.VALIDATION_ERROR) {
    super(message, code, 400);
  }
}

export class AuthError extends AppError {
  constructor(message: string = 'Authentication required', code: ErrorCode = ErrorCode.UNAUTHORIZED) {
    super(message, code, 401);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(message, ErrorCode.NOT_FOUND, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'Resource already exists') {
    super(message, ErrorCode.ALREADY_EXISTS, 409);
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Rate limit exceeded') {
    super(message, ErrorCode.RATE_LIMIT_EXCEEDED, 429);
  }
}

export class DatabaseError extends AppError {
  constructor(message: string = 'Database operation failed') {
    super(message, ErrorCode.DATABASE_ERROR, 500);
  }
}

export class ExternalServiceError extends AppError {
  constructor(message: string = 'External service error') {
    super(message, ErrorCode.EXTERNAL_SERVICE_ERROR, 502);
  }
}

// Error response interface
export interface ErrorResponse {
  error: true;
  message: string;
  code: string;
  details?: unknown;
}

// Format error response
export function formatErrorResponse(
  error: Error | AppError,
  includeDetails: boolean = false
): ErrorResponse {
  if (error instanceof AppError) {
    const response: ErrorResponse = {
      error: true,
      message: error.message,
      code: error.code,
    };
    
    if (includeDetails && process.env.NODE_ENV === 'development') {
      response.details = {
        stack: error.stack,
      };
    }
    
    return response;
  }
  
  // Generic error
  return {
    error: true,
    message: process.env.NODE_ENV === 'development' 
      ? error.message 
      : 'An unexpected error occurred',
    code: ErrorCode.INTERNAL_ERROR,
  };
}

// Create HTTP response from error
export function createErrorResponse(error: Error | AppError): HttpResponseInit {
  const statusCode = error instanceof AppError ? error.statusCode : 500;
  const body = formatErrorResponse(error, process.env.NODE_ENV === 'development');
  
  // Log error for debugging
  console.error(`[ERROR] ${error.message}`, {
    code: error instanceof AppError ? error.code : 'UNKNOWN',
    statusCode,
    stack: error.stack,
  });
  
  return {
    status: statusCode,
    jsonBody: body,
    headers: {
      'Content-Type': 'application/json',
    },
  };
}

// Wrapper function for Azure Functions handlers
export function withErrorHandler<T extends (...args: unknown[]) => Promise<HttpResponseInit>>(
  handler: T
): T {
  return (async (...args: Parameters<T>): Promise<HttpResponseInit> => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof Error) {
        return createErrorResponse(error);
      }
      return createErrorResponse(new AppError('Unknown error occurred'));
    }
  }) as T;
}

// Utility to validate required fields
export function validateRequired(
  data: Record<string, unknown>,
  fields: string[]
): void {
  const missing = fields.filter(field => {
    const value = data[field];
    return value === undefined || value === null || value === '';
  });
  
  if (missing.length > 0) {
    throw new ValidationError(
      `Missing required fields: ${missing.join(', ')}`,
      ErrorCode.MISSING_FIELD
    );
  }
}

// Utility to validate field types
export function validateFieldType(
  value: unknown,
  fieldName: string,
  expectedType: 'string' | 'number' | 'boolean' | 'object' | 'array'
): void {
  let isValid = false;
  
  switch (expectedType) {
    case 'string':
      isValid = typeof value === 'string';
      break;
    case 'number':
      isValid = typeof value === 'number' && !isNaN(value);
      break;
    case 'boolean':
      isValid = typeof value === 'boolean';
      break;
    case 'object':
      isValid = typeof value === 'object' && value !== null && !Array.isArray(value);
      break;
    case 'array':
      isValid = Array.isArray(value);
      break;
  }
  
  if (!isValid) {
    throw new ValidationError(
      `Field '${fieldName}' must be of type ${expectedType}`,
      ErrorCode.INVALID_INPUT
    );
  }
}

// Utility to validate numeric range
export function validateRange(
  value: number,
  fieldName: string,
  min?: number,
  max?: number
): void {
  if (min !== undefined && value < min) {
    throw new ValidationError(
      `Field '${fieldName}' must be at least ${min}`,
      ErrorCode.INVALID_INPUT
    );
  }
  
  if (max !== undefined && value > max) {
    throw new ValidationError(
      `Field '${fieldName}' must be at most ${max}`,
      ErrorCode.INVALID_INPUT
    );
  }
}
