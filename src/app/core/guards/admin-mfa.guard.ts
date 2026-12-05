import { CanActivateFn } from '@angular/router';
import { adminAuthGuard } from './admin-auth.guard';

/**
 * Backward-compatible alias delegating to `adminAuthGuard`.
 */
export const adminMfaGuard: CanActivateFn = adminAuthGuard;
