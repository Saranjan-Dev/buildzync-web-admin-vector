import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, finalize, tap } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import {
  AdminAuthSessionResponse,
  AdminMfaVerifyRequest,
  AdminPrincipal,
  AdminSessionState,
  AdminSignInChallengeResponse,
  AdminSignInRequest,
  SystemRole,
} from '../models';

const INITIAL_SESSION_STATE: AdminSessionState = {
  isAuthenticated: false,
  mfaVerified: false,
  accessToken: null,
  expiresAt: null,
  principal: null,
};

/**
 * Production HTTP implementation of AdminAuthService wired to Dev1's .NET JWT + MFA endpoints.
 */
@Injectable()
export class HttpAdminAuthService extends AdminAuthService {
  private readonly api = inject(ApiService);
  private readonly _session = signal<AdminSessionState>(INITIAL_SESSION_STATE);
  private readonly _pendingVerificationsCount = signal<number>(0);
  private readonly _hasUnreadNotifications = signal<boolean>(false);

  override readonly session = this._session.asReadonly();
  override readonly currentAdmin = computed<AdminPrincipal | null>(
    () => this._session().principal,
  );
  override readonly isAuthenticated = computed<boolean>(() => this._session().isAuthenticated);
  override readonly isMfaVerified = computed<boolean>(() => this._session().mfaVerified);
  override readonly accessToken = computed<string | null>(() => this._session().accessToken);
  override readonly pendingVerificationsCount = this._pendingVerificationsCount.asReadonly();
  override readonly hasUnreadNotifications = this._hasUnreadNotifications.asReadonly();

  override signIn(request: AdminSignInRequest): Observable<AdminSignInChallengeResponse> {
    return this.api.post<AdminSignInChallengeResponse, AdminSignInRequest>(
      ADMIN_API_ENDPOINTS.auth.signIn,
      request,
    );
  }

  override verifyMfa(request: AdminMfaVerifyRequest): Observable<AdminAuthSessionResponse> {
    return this.api
      .post<AdminAuthSessionResponse, AdminMfaVerifyRequest>(
        ADMIN_API_ENDPOINTS.auth.mfaVerify,
        request,
      )
      .pipe(tap((response) => this.setSession(response)));
  }

  override signOut(): Observable<void> {
    return this.api
      .post<void, Record<string, never>>(ADMIN_API_ENDPOINTS.auth.signOut, {})
      .pipe(finalize(() => this.clearSession()));
  }

  override setSession(response: AdminAuthSessionResponse): void {
    this._session.set({
      isAuthenticated: true,
      mfaVerified: response.mfaVerified,
      accessToken: response.accessToken,
      expiresAt: response.expiresAt,
      principal: response.principal,
    });
  }

  override clearSession(): void {
    this._session.set(INITIAL_SESSION_STATE);
    this._pendingVerificationsCount.set(0);
    this._hasUnreadNotifications.set(false);
  }

  override getAccessToken(): string | null {
    return this._session().accessToken;
  }

  override hasRole(role: SystemRole): boolean {
    return this._session().principal?.role === role;
  }

  override isSessionExpired(): boolean {
    const expiresAt = this._session().expiresAt;
    if (!expiresAt) {
      return true;
    }
    const expiresMs = Date.parse(expiresAt);
    return Number.isNaN(expiresMs) || expiresMs <= Date.now();
  }

  override setPendingVerificationsCount(count: number): void {
    this._pendingVerificationsCount.set(Math.max(0, count));
  }

  override setHasUnreadNotifications(hasUnread: boolean): void {
    this._hasUnreadNotifications.set(hasUnread);
  }
}
