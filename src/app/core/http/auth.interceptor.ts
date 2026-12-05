import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdminAuthService } from '../auth/admin-auth.service';
import { ToastService } from '../services/toast.service';

function createCorrelationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `bz-adm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Attaches Admin authorization headers, cookie credentials when configured,
 * and correlation IDs to API requests; enforces 401 session revocation and 403 notices.
 */
export const adminAuthInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AdminAuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  const normalizedBaseUrl = environment.apiBaseUrl.replace(/\/+$/, '');
  const isApiRequest =
    req.url.startsWith(normalizedBaseUrl) || req.url.startsWith('/v1/');

  if (!isApiRequest) {
    return next(req);
  }

  const token = authService.getAccessToken();
  const headers: Record<string, string> = {
    'X-Correlation-Id': req.headers.get('X-Correlation-Id') ?? createCorrelationId(),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const authReq = req.clone({
    setHeaders: headers,
    withCredentials: environment.useCookieAuth,
  });

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401) {
          authService.clearSession();
          void router.navigate(['/admin/auth'], {
            queryParams: { reason: 'session_expired' },
          });
        } else if (error.status === 403) {
          toast.error(
            'Access Denied',
            'Your administrative session is not authorized to perform this action.',
          );
        }
      }
      return throwError(() => error);
    }),
  );
};
