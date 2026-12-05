import { Signal } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AdminAuthSessionResponse,
  AdminMfaConfirmRequest,
  AdminMfaSetupResponse,
  AdminMfaVerifyRequest,
  AdminPrincipal,
  AdminSessionState,
  AdminSignInChallengeResponse,
  AdminSignInRequest,
  SystemRole,
} from '../../data/models';

/**
 * Abstract Platform Admin authentication & MFA session contract.
 * Implemented by StubAdminAuthService (development) or HttpAdminAuthService (.NET JWT API).
 * Strictly enforces credential + server-verified MFA (no Google OIDC, no self-registration).
 */
export abstract class AdminAuthService {
  abstract readonly session: Signal<AdminSessionState>;
  abstract readonly currentAdmin: Signal<AdminPrincipal | null>;
  abstract readonly isAuthenticated: Signal<boolean>;
  abstract readonly isMfaVerified: Signal<boolean>;
  abstract readonly accessToken: Signal<string | null>;
  abstract readonly pendingVerificationsCount: Signal<number>;
  abstract readonly hasUnreadNotifications: Signal<boolean>;

  abstract signIn(request: AdminSignInRequest): Observable<AdminSignInChallengeResponse>;
  abstract verifyMfa(request: AdminMfaVerifyRequest): Observable<AdminAuthSessionResponse>;
  abstract enableMfa(setupToken: string): Observable<AdminMfaSetupResponse>;
  abstract confirmMfa(request: AdminMfaConfirmRequest): Observable<AdminAuthSessionResponse>;
  abstract refreshSession(): Observable<AdminAuthSessionResponse>;
  abstract loadCurrentAdmin(): Observable<AdminPrincipal>;
  abstract ensureSessionVerified(): Observable<boolean>;
  abstract signOut(): Observable<void>;

  abstract setSession(response: AdminAuthSessionResponse): void;
  abstract clearSession(): void;
  abstract getAccessToken(): string | null;
  abstract getRefreshToken(): string | null;
  abstract hasRole(role: SystemRole): boolean;
  abstract isSessionExpired(): boolean;
  abstract setPendingVerificationsCount(count: number): void;
  abstract setHasUnreadNotifications(hasUnread: boolean): void;
}
