import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdminAuthService } from '../auth/admin-auth.service';

/**
 * Functional route guard protecting all `/admin/*` console routes (`ADM-SCR-002`..`ADM-SCR-009`).
 * Verifies active authentication, non-expired JWT session, and live `mfaVerified` state from
 * the JWT / `/api/v1/auth/me` response.
 */
export const adminAuthGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AdminAuthService);
  const router = inject(Router);

  if (authService.isAuthenticated() && authService.isSessionExpired()) {
    authService.clearSession();
    return router.createUrlTree(['/admin/auth'], {
      queryParams: { reason: 'session_expired', returnUrl: state.url },
    });
  }

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/admin/auth'], {
      queryParams: { mfa: 'required', returnUrl: state.url },
    });
  }

  if (!environment.mfaRequired) {
    return true;
  }

  return authService.ensureSessionVerified().pipe(
    map((verified) =>
      verified
        ? true
        : router.createUrlTree(['/admin/auth'], {
            queryParams: { mfa: 'required', returnUrl: state.url },
          }),
    ),
  );
};
