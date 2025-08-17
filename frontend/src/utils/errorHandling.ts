// Enhanced error handling utilities

export interface AppError {
  type: 'network' | 'validation' | 'server' | 'auth' | 'unknown';
  message: string;
  code?: string | number;
  details?: any;
  timestamp: Date;
}

export class ErrorHandler {
  static parseError(error: any): AppError {
    const timestamp = new Date();

    // Network errors
    if (error.code === 'NETWORK_ERROR' || error.message === 'Network Error') {
      return {
        type: 'network',
        message: 'Unable to connect to the server. Please check your internet connection and try again.',
        code: error.code,
        timestamp,
      };
    }

    // Timeout errors
    if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      return {
        type: 'network',
        message: 'Request timed out. The server is taking too long to respond.',
        code: 'TIMEOUT',
        timestamp,
      };
    }

    // HTTP status errors
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;

      switch (status) {
        case 400:
          return {
            type: 'validation',
            message: data?.message || 'Invalid request. Please check your input and try again.',
            code: status,
            details: data?.errors,
            timestamp,
          };

        case 401:
          return {
            type: 'auth',
            message: 'Authentication required. Please log in and try again.',
            code: status,
            timestamp,
          };

        case 403:
          return {
            type: 'auth',
            message: 'Access denied. You don\'t have permission to perform this action.',
            code: status,
            timestamp,
          };

        case 404:
          return {
            type: 'server',
            message: 'The requested resource was not found.',
            code: status,
            timestamp,
          };

        case 422:
          return {
            type: 'validation',
            message: data?.message || 'Validation failed. Please check your input.',
            code: status,
            details: data?.errors,
            timestamp,
          };

        case 429:
          return {
            type: 'server',
            message: 'Too many requests. Please wait a moment and try again.',
            code: status,
            timestamp,
          };

        case 500:
          return {
            type: 'server',
            message: 'Internal server error. Please try again later.',
            code: status,
            timestamp,
          };

        case 502:
        case 503:
        case 504:
          return {
            type: 'server',
            message: 'Service temporarily unavailable. Please try again later.',
            code: status,
            timestamp,
          };

        default:
          return {
            type: 'server',
            message: data?.message || `Server error (${status}). Please try again.`,
            code: status,
            details: data,
            timestamp,
          };
      }
    }

    // Generic error fallback
    return {
      type: 'unknown',
      message: error.message || 'An unexpected error occurred. Please try again.',
      code: error.code,
      details: error,
      timestamp,
    };
  }

  static getUserFriendlyMessage(error: AppError): string {
    switch (error.type) {
      case 'network':
        return 'Connection problem. Please check your internet and try again.';
      case 'auth':
        return 'Authentication issue. Please log in again.';
      case 'validation':
        return error.details ? 
          `Validation error: ${Object.values(error.details).join(', ')}` : 
          error.message;
      case 'server':
        return error.code === 429 ? 
          'Too many requests. Please wait and try again.' :
          'Server issue. Please try again later.';
      default:
        return error.message;
    }
  }

  static shouldRetry(error: AppError): boolean {
    // Retry on network errors and temporary server errors
    return error.type === 'network' || 
           (error.type === 'server' && typeof error.code === 'number' && error.code >= 500);
  }

  static getRetryDelay(attemptNumber: number): number {
    // Exponential backoff: 1s, 2s, 4s, 8s, max 30s
    return Math.min(1000 * Math.pow(2, attemptNumber - 1), 30000);
  }
}

// React hook for consistent error handling
export const useErrorHandling = () => {
  const handleError = (error: any, context?: string) => {
    const appError = ErrorHandler.parseError(error);
    const userMessage = ErrorHandler.getUserFriendlyMessage(appError);
    
    console.error(`Error ${context ? `in ${context}` : ''}:`, {
      original: error,
      parsed: appError,
      userMessage,
    });

    // In production, send to error reporting service
    if (process.env.NODE_ENV === 'production') {
      // Example: Sentry.captureException(appError);
    }

    return {
      error: appError,
      userMessage,
      shouldRetry: ErrorHandler.shouldRetry(appError),
    };
  };

  return { handleError };
};

// Retry utility function
export const retryWithBackoff = async <T>(
  fn: () => Promise<T>,
  maxAttempts: number = 3,
  context?: string
): Promise<T> => {
  let lastError: any;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const appError = ErrorHandler.parseError(error);
      
      if (!ErrorHandler.shouldRetry(appError) || attempt === maxAttempts) {
        throw error;
      }

      const delay = ErrorHandler.getRetryDelay(attempt);
      console.log(`Retry ${attempt}/${maxAttempts} for ${context || 'operation'} in ${delay}ms`);
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError;
};
