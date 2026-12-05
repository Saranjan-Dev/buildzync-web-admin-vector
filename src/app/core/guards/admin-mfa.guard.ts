import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AdminAuthService } from '../auth/admin-auth.service';

/**
 * Protects all `/admin/*` console routes (`ADM-SCR-002`..`ADM-SCR-009`).
 * Unauthenticated or MFA-unverified sessions redirect to `/admin/auth?mfa=required`.
 * Note: Server authorization re-validates MFA/session and role on every API request.
 */
export const adminMfaGuard: CanActivateFn = () => {
  const authService = inject(AdminAuthService);
  const router = inject(Router);

  const hasValidSession =
    authService.isAuthenticated() &&
    (!environment.mfaRequired || authService.isMfaVerified());

  if (hasValidSession) {
    return true;
  }

  return router.createUrlTree(['/admin/auth'], {
    queryParams: { mfa: 'required' },
  });
};
