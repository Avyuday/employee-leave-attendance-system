import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ApiError } from '../models/models';
import { NotificationService } from '../services/notification.service';

/**
 * Global HTTP error interceptor.
 * Shows one toast per failed call, then re-throws so components can still show field-level messages.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notify = inject(NotificationService);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      let message: string;
      if (err.status === 0) {
        message = 'Cannot reach the server. Is the Spring Boot API running on port 8080?';
      } else {
        const body = err.error as Partial<ApiError> | null;
        const hasFieldErrors = !!body && !!body.fieldErrors && Object.keys(body.fieldErrors).length > 0;
        if (err.status === 400 && hasFieldErrors) {
          message = 'Please correct the highlighted fields.';
        } else {
          message = body && typeof body === 'object' && body.message
            ? body.message
            : `Unexpected error (HTTP ${err.status})`;
        }
      }
      notify.error(message);
      return throwError(() => err);
    })
  );
};
