import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AdminAuthService } from '../auth/admin-auth.service';

/**
 * Functional route guard protecting all `/admin/*` console routes (`ADM-SCR-002`..`ADM-SCR-009`).
 * Verifies active authentication, non-expired JWT session, and mandatory MFA verification.
 * Note: Server authorization re-validates MFA/session and role on every API request.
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

  const hasValidSession =
    authService.isAuthenticated() &&
    (!environment.mfaRequired || authService.isMfaVerified());

  if (hasValidSession) {
    return true;
  }

  return router.createUrlTree(['/admin/auth'], {
    queryParams: { mfa: 'required', returnUrl: state.url },
  });
};
