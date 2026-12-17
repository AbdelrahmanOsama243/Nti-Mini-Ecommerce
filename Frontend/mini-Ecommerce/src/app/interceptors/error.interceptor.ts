import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

export interface ValidationError {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  success: boolean;
  message?: string;
  errors?: ValidationError[];
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const apiError: ApiErrorResponse = {
        success: false,
        message: error.message || 'An unexpected error occurred',
      };

      if (error.error) {
        if (typeof error.error === 'object') {
          apiError.message = error.error.message || apiError.message;
          if (error.error.errors && Array.isArray(error.error.errors)) {
            apiError.errors = error.error.errors;
          }
        } else if (typeof error.error === 'string') {
          apiError.message = error.error;
        }
      }

      switch (error.status) {
        case 400:
          if (!apiError.errors) {
            apiError.message = apiError.message || 'Bad request. Please check your input.';
          }
          break;
        case 401:
          apiError.message = apiError.message || 'Authentication required. Please log in.';
          break;
        case 403:
          apiError.message = apiError.message || 'Access denied. You do not have permission.';
          break;
        case 404:
          apiError.message = apiError.message || 'Resource not found.';
          break;
        case 409:
          apiError.message = apiError.message || 'Conflict. Resource already exists.';
          break;
        case 500:
          apiError.message = apiError.message || 'Server error. Please try again later.';
          break;
        default:
          apiError.message = apiError.message || `Error ${error.status}: ${error.statusText}`;
      }

      const enhancedError = new HttpErrorResponse({
        error: apiError,
        headers: error.headers,
        status: error.status,
        statusText: error.statusText,
        url: error.url ?? undefined,
      });

      return throwError(() => enhancedError);
    })
  );
};
