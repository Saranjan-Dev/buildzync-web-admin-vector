import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SystemRole } from '../../data/models';
import { AdminAuthService } from '../auth/admin-auth.service';
import { ToastService } from '../services/toast.service';

/**
 * Functional route guard enforcing PlatformAdmin (or route-configured `data.roles`) authorization.
 */
export const adminRoleGuard: CanActivateFn = (route) => {
  const authService = inject(AdminAuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  const configuredRoles = route.data['roles'] as readonly SystemRole[] | undefined;
  const allowedRoles: readonly SystemRole[] =
    configuredRoles && configuredRoles.length > 0 ? configuredRoles : ['PlatformAdmin'];

  const principal = authService.currentAdmin();
  if (principal !== null && allowedRoles.includes(principal.role)) {
    return true;
  }

  toast.error(
    'Access Denied',
    'Platform Admin privileges are required to access this governance console.',
  );

  return router.createUrlTree(['/admin/auth'], {
    queryParams: { reason: 'unauthorized' },
  });
};
