import { Injectable, computed, signal } from '@angular/core';
import {
  AdminAuthSessionResponse,
  AdminPrincipal,
  AdminSessionState,
} from '../../data/models';

const INITIAL_SESSION_STATE: AdminSessionState = {
  isAuthenticated: false,
  mfaVerified: false,
  accessToken: null,
  expiresAt: null,
  principal: null,
};

/**
 * Signal-based Platform Admin authentication & MFA session store skeleton.
 * Ready to bind to Dev1's ASP.NET Core credential + TOTP MFA endpoints.
 * Never holds hardcoded demo credentials or local-only MFA bypasses.
 */
@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  private readonly _session = signal<AdminSessionState>(INITIAL_SESSION_STATE);
  private readonly _pendingVerificationsCount = signal<number>(0);
  private readonly _hasUnreadNotifications = signal<boolean>(false);

  readonly session = this._session.asReadonly();
  readonly currentAdmin = computed<AdminPrincipal | null>(() => this._session().principal);
  readonly isAuthenticated = computed<boolean>(() => this._session().isAuthenticated);
  readonly isMfaVerified = computed<boolean>(() => this._session().mfaVerified);
  readonly accessToken = computed<string | null>(() => this._session().accessToken);

  readonly pendingVerificationsCount = this._pendingVerificationsCount.asReadonly();
  readonly hasUnreadNotifications = this._hasUnreadNotifications.asReadonly();

  setSession(response: AdminAuthSessionResponse): void {
    this._session.set({
      isAuthenticated: true,
      mfaVerified: response.mfaVerified,
      accessToken: response.accessToken,
      expiresAt: response.expiresAt,
      principal: response.principal,
    });
  }

  clearSession(): void {
    this._session.set(INITIAL_SESSION_STATE);
    this._pendingVerificationsCount.set(0);
    this._hasUnreadNotifications.set(false);
  }

  getAccessToken(): string | null {
    return this._session().accessToken;
  }

  setPendingVerificationsCount(count: number): void {
    this._pendingVerificationsCount.set(Math.max(0, count));
  }

  setHasUnreadNotifications(hasUnread: boolean): void {
    this._hasUnreadNotifications.set(hasUnread);
  }
}
