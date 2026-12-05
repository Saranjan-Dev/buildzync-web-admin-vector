import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, shareReplay, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdminAuthService } from '../auth/admin-auth.service';
import { ToastService } from '../services/toast.service';

/** Marks a request that has already been retried after a 401 token refresh. */
export const IS_AUTH_RETRY = new HttpContextToken<boolean>(() => false);

/** Skips attaching Authorization Bearer header (used for anonymous login/refresh calls). */
export const SKIP_AUTH_HEADER = new HttpContextToken<boolean>(() => false);

let refreshInFlight$: Observable<string> | null = null;

function createCorrelationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `bz-adm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isAuthEndpoint(url: string, suffix: string): boolean {
  const cleanUrl = url.split('?')[0].toLowerCase();
  return cleanUrl.endsWith(suffix);
}

/**
 * Attaches `Authorization: Bearer <accessToken>` and correlation IDs to API requests.
 * On `401 Unauthorized`, attempts `POST /api/v1/auth/refresh` once (deduplicated across
 * concurrent requests), retrying the original request with the new token or redirecting
 * to `/login` on failure.
 */
export const adminAuthInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AdminAuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  const normalizedBaseUrl = environment.apiBaseUrl.replace(/\/+$/, '');
  const isApiRequest =
    req.url.startsWith(normalizedBaseUrl) ||
    req.url.startsWith('/api/v1/') ||
    req.url.startsWith('/v1/');

  if (!isApiRequest) {
    return next(req);
  }

  const isLoginReq = isAuthEndpoint(req.url, '/auth/login');
  const isRefreshReq = isAuthEndpoint(req.url, '/auth/refresh');
  const isLogoutReq = isAuthEndpoint(req.url, '/auth/logout');
  const isMfaVerifyReq = isAuthEndpoint(req.url, '/auth/mfa/verify');
  const isMfaSetupReq =
    isAuthEndpoint(req.url, '/me/mfa/enable') ||
    isAuthEndpoint(req.url, '/me/mfa/confirm') ||
    isAuthEndpoint(req.url, '/auth/mfa/enable') ||
    isAuthEndpoint(req.url, '/auth/mfa/confirm');
  const skipAuthHeader =
    req.context.get(SKIP_AUTH_HEADER) || isLoginReq || isRefreshReq || isMfaVerifyReq;

  const token = authService.getAccessToken();
  const headers: Record<string, string> = {
    'X-Correlation-Id': req.headers.get('X-Correlation-Id') ?? createCorrelationId(),
  };

  if (token && !skipAuthHeader && !req.headers.has('Authorization')) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const authReq = req.clone({
    setHeaders: headers,
    withCredentials: environment.useCookieAuth,
  });

  const redirectToLogin = (): void => {
    authService.clearSession();
    void router.navigate(['/admin/auth'], {
      queryParams: { reason: 'session_expired' },
    });
  };

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      if (error.status === 401) {
        // Never attempt token refresh on login, MFA verification/setup, refresh, logout, or retried requests
        if (isLoginReq || isMfaVerifyReq || isMfaSetupReq) {
          return throwError(() => error);
        }

        if (isRefreshReq || isLogoutReq || req.context.get(IS_AUTH_RETRY)) {
          redirectToLogin();
          return throwError(() => error);
        }

        if (!authService.getRefreshToken()) {
          redirectToLogin();
          return throwError(() => error);
        }

        if (!refreshInFlight$) {
          refreshInFlight$ = authService.refreshSession().pipe(
            map((session) => {
              if (!session.accessToken) {
                throw error;
              }
              return session.accessToken;
            }),
            shareReplay(1),
            finalize(() => {
              refreshInFlight$ = null;
            }),
          );
        }

        return refreshInFlight$.pipe(
          switchMap((newToken) => {
            const retriedReq = req.clone({
              setHeaders: {
                'X-Correlation-Id':
                  authReq.headers.get('X-Correlation-Id') ?? createCorrelationId(),
                Authorization: `Bearer ${newToken}`,
              },
              withCredentials: environment.useCookieAuth,
              context: req.context.set(IS_AUTH_RETRY, true),
            });
            return next(retriedReq);
          }),
          catchError((refreshErr: unknown) => {
            redirectToLogin();
            return throwError(() => refreshErr);
          }),
        );
      }

      if (error.status === 403) {
        toast.error(
          'Access Denied',
          'Your administrative session is not authorized to perform this action.',
        );
      }

      return throwError(() => error);
    }),
  );
};
