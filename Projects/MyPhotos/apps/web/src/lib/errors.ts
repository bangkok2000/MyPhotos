import { logger } from './logger'

export class AppError extends Error {
  public readonly statusCode: number
  public readonly isOperational: boolean
  public readonly code?: string

  constructor(
    message: string,
    statusCode: number = 500,
    code?: string,
    isOperational: boolean = true
  ) {
    super(message)
    this.statusCode = statusCode
    this.code = code
    this.isOperational = isOperational

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError)
    }

    this.name = this.constructor.name
  }
}

export class ValidationError extends AppError {
  constructor(message: string, code?: string) {
    super(message, 400, code)
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required', code?: string) {
    super(message, 401, code)
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Access denied', code?: string) {
    super(message, 403, code)
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found', code?: string) {
    super(message, 404, code)
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'Resource conflict', code?: string) {
    super(message, 409, code)
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Rate limit exceeded', code?: string) {
    super(message, 429, code)
  }
}

export class DatabaseError extends AppError {
  constructor(message: string = 'Database operation failed', code?: string) {
    super(message, 500, code)
  }
}

export class StorageError extends AppError {
  constructor(message: string = 'Storage operation failed', code?: string) {
    super(message, 500, code)
  }
}

export class ProcessingError extends AppError {
  constructor(message: string = 'Processing failed', code?: string) {
    super(message, 500, code)
  }
}

// Error handler for async operations
export function asyncHandler<T extends (...args: any[]) => Promise<any>>(
  fn: T
): (...args: Parameters<T>) => Promise<ReturnType<T>> {
  return async (...args: Parameters<T>): Promise<ReturnType<T>> => {
    try {
      return await fn(...args)
    } catch (error) {
      logger.error('Async operation failed', { 
        function: fn.name,
        args: args.map(arg => typeof arg === 'object' ? '[Object]' : String(arg)),
        error: error as Error
      })
      throw error
    }
  }
}

// Error handler for API routes
export function apiErrorHandler(error: unknown) {
  if (error instanceof AppError) {
    logger.warn('Handled application error', {
      statusCode: error.statusCode,
      code: error.code,
      message: error.message
    })
    
    return {
      error: error.message,
      code: error.code,
      statusCode: error.statusCode
    }
  }

  // Handle unexpected errors
  const unexpectedError = error as Error
  logger.error('Unexpected error occurred', {
    name: unexpectedError.name,
    message: unexpectedError.message,
    stack: unexpectedError.stack,
    error: unexpectedError
  })

  return {
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
    statusCode: 500
  }
}

// Error boundary for React components
export function errorBoundary(error: Error, errorInfo: React.ErrorInfo) {
  logger.error('React error boundary caught error', {
    componentStack: errorInfo.componentStack,
    errorName: error.name,
    errorMessage: error.message,
    error: error
  })
}

// Validation error formatter
export function formatValidationErrors(errors: Record<string, string[]>): string[] {
  return Object.entries(errors).flatMap(([field, fieldErrors]) =>
    fieldErrors.map(error => `${field}: ${error}`)
  )
}

// Database error handler
export function handleDatabaseError(error: any): never {
  if (error.code === 'P2002') {
    throw new ConflictError('Resource already exists', 'DUPLICATE_ENTRY')
  }
  
  if (error.code === 'P2025') {
    throw new NotFoundError('Resource not found', 'NOT_FOUND')
  }
  
  if (error.code === 'P2003') {
    throw new ValidationError('Invalid reference', 'FOREIGN_KEY_CONSTRAINT')
  }
  
  logger.error('Database error occurred', { 
    code: error.code,
    message: error.message,
    error: error
  })
  
  throw new DatabaseError('Database operation failed', 'DATABASE_ERROR')
}

// Storage error handler
export function handleStorageError(error: any): never {
  if (error.code === 'NoSuchKey') {
    throw new NotFoundError('File not found', 'FILE_NOT_FOUND')
  }
  
  if (error.code === 'AccessDenied') {
    throw new AuthorizationError('Access denied to storage', 'STORAGE_ACCESS_DENIED')
  }
  
  logger.error('Storage error occurred', { 
    code: error.code,
    message: error.message,
    error: error
  })
  
  throw new StorageError('Storage operation failed', 'STORAGE_ERROR')
}

// Rate limit error handler
export function handleRateLimitError(identifier: string): never {
  logger.warn('Rate limit exceeded', { identifier })
  throw new RateLimitError('Too many requests', 'RATE_LIMIT_EXCEEDED')
}

// Security error handler
export function handleSecurityError(event: string, details: any): never {
  logger.warn('Security violation detected', { event, details })
  throw new AuthorizationError('Security violation', 'SECURITY_VIOLATION')
}

// Error response formatter for API routes
export function formatErrorResponse(error: unknown, requestId?: string) {
  const errorResponse = apiErrorHandler(error)
  
  return {
    ...errorResponse,
    timestamp: new Date().toISOString(),
    requestId,
    path: '/api/error' // This will be overridden by the actual route
  }
}

// Error logging with context
export function logErrorWithContext(
  error: Error,
  context: {
    userId?: string
    sessionId?: string
    requestId?: string
    path?: string
    method?: string
    [key: string]: any
  }
) {
  logger.error(error.message, { ...context, error })
}

// Performance error threshold
export const PERFORMANCE_THRESHOLDS = {
  API_RESPONSE: 1000, // 1 second
  DATABASE_QUERY: 500,  // 500ms
  IMAGE_PROCESSING: 5000, // 5 seconds
  FILE_UPLOAD: 30000, // 30 seconds
} as const

// Check if operation exceeds performance threshold
export function checkPerformanceThreshold(
  operation: keyof typeof PERFORMANCE_THRESHOLDS,
  duration: number
): boolean {
  const threshold = PERFORMANCE_THRESHOLDS[operation]
  return duration > threshold
}
