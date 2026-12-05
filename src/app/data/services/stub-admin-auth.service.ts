import { Injectable, computed, signal } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import {
  AdminAuthSessionResponse,
  AdminMfaConfirmRequest,
  AdminMfaSetupResponse,
  AdminMfaVerifyRequest,
  AdminPrincipal,
  AdminSessionState,
  AdminSignInChallengeResponse,
  AdminSignInRequest,
  ApiErrorEnvelope,
  SystemRole,
} from '../models';

const STUB_SESSION_STORAGE_KEY = 'bz_admin_stub_session';
const SESSION_DURATION_MS = 4 * 60 * 60 * 1000;
const CHALLENGE_DURATION_MS = 5 * 60 * 1000;

interface StagedChallenge {
  challengeId: string;
  email: string;
  expiresAtMs: number;
}

const INITIAL_SESSION_STATE: AdminSessionState = {
  isAuthenticated: false,
  mfaVerified: false,
  accessToken: null,
  expiresAt: null,
  principal: null,
};

/**
 * Temporary swappable stub implementation of AdminAuthService.
 * Swap to HttpAdminAuthService in app.config.ts when .NET JWT endpoints are live.
 */
@Injectable()
export class StubAdminAuthService extends AdminAuthService {
  private readonly _session = signal<AdminSessionState>(this.restoreSession());
  private readonly _pendingVerificationsCount = signal<number>(0);
  private readonly _hasUnreadNotifications = signal<boolean>(true);
  private stagedChallenge: StagedChallenge | null = null;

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
    const email = request.email.trim().toLowerCase();
    const password = request.password;

    if (!email || !password || password.length < 8) {
      return this.failWith({
        status: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid administrator email or password.',
      });
    }

    if (email === 'locked@buildzync.lk') {
      return this.failWith({
        status: 423,
        code: 'ACCOUNT_LOCKED',
        message: 'Administrator account is locked due to governance policy hold.',
      });
    }

    if (email === 'invalid@buildzync.lk') {
      return this.failWith({
        status: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Credentials could not be verified. Check your email and password.',
      });
    }

    const challengeId = `mfa-chl-${Date.now()}`;
    const expiresAt = new Date(Date.now() + CHALLENGE_DURATION_MS).toISOString();

    this.stagedChallenge = {
      challengeId,
      email,
      expiresAtMs: Date.now() + CHALLENGE_DURATION_MS,
    };

    return of({
      challengeId,
      mfaRequired: true,
      mfaSetupRequired: false,
      mfaChallengeToken: `stub-chl-${challengeId}`,
      mfaSetupToken: null,
      expiresAt,
      email,
      fullName: this.deriveDisplayName(email),
    }).pipe(delay(280));
  }

  override verifyMfa(request: AdminMfaVerifyRequest): Observable<AdminAuthSessionResponse> {
    const code = request.code.trim();
    const staged = this.stagedChallenge;

    if (
      !staged ||
      (request.challengeId && staged.challengeId !== request.challengeId) ||
      Date.now() > staged.expiresAtMs
    ) {
      return this.failWith({
        status: 401,
        code: 'MFA_CHALLENGE_EXPIRED',
        message: 'Your MFA challenge has expired. Please re-enter your credentials.',
      });
    }

    if (!/^\d{6}$/.test(code) || code === '000000') {
      return this.failWith({
        status: 401,
        code: 'INVALID_MFA_CODE',
        message: 'Invalid 6-digit authenticator verification code.',
      });
    }

    const displayName = this.deriveDisplayName(staged.email);
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS).toISOString();
    const response: AdminAuthSessionResponse = {
      accessToken: `bz-adm-stub-jwt.${btoa(staged.email).replace(/=/g, '')}.${Date.now()}`,
      expiresAt,
      mfaVerified: true,
      principal: {
        id: 'adm-001',
        fullName: displayName,
        email: staged.email,
        phone: '+94 11 245 8900',
        role: 'PlatformAdmin',
        mfaEnabled: true,
        mfaVerified: true,
        tokenVersion: 1,
        preferredLocale: 'en',
        avatarUrl: null,
        lastLoginAt: new Date().toISOString(),
        failedLoginAttempts: 0,
      },
    };

    this.stagedChallenge = null;
    this.setSession(response);

    return of(response).pipe(delay(280));
  }

  override enableMfa(setupToken: string): Observable<AdminMfaSetupResponse> {
    if (!setupToken) {
      return this.failWith({
        status: 401,
        code: 'INVALID_MFA_SETUP_TOKEN',
        message: 'MFA setup token is required.',
      });
    }
    const secret = 'JBSWY3DPEHPK3PXP';
    return of({
      setupId: `mfs-${Date.now()}`,
      secret,
      otpauthUri: `otpauth://totp/BuildZync:admin@buildzync.lk?secret=${secret}&issuer=BuildZync&algorithm=SHA1&digits=6&period=30`,
      expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
      issuer: 'BuildZync',
      algorithm: 'SHA1',
      digits: 6,
      periodSeconds: 30,
    }).pipe(delay(150));
  }

  override confirmMfa(request: AdminMfaConfirmRequest): Observable<AdminAuthSessionResponse> {
    if (!request.setupToken || !/^\d{6}$/.test(request.code.trim())) {
      return this.failWith({
        status: 401,
        code: 'INVALID_MFA_CODE',
        message: 'Invalid 6-digit authenticator verification code.',
      });
    }
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS).toISOString();
    const response: AdminAuthSessionResponse = {
      accessToken: `bz-adm-stub-jwt.setup.${Date.now()}`,
      expiresAt,
      mfaVerified: true,
      principal: {
        id: 'adm-001',
        fullName: 'Platform Admin',
        email: 'admin@buildzync.lk',
        phone: '+94 11 245 8900',
        role: 'PlatformAdmin',
        mfaEnabled: true,
        mfaVerified: true,
        tokenVersion: 1,
        preferredLocale: 'en',
        avatarUrl: null,
        lastLoginAt: new Date().toISOString(),
        failedLoginAttempts: 0,
      },
    };
    this.setSession(response);
    return of(response).pipe(delay(200));
  }

  override ensureSessionVerified(): Observable<boolean> {
    return of(
      this.isAuthenticated() &&
        !this.isSessionExpired() &&
        this.isMfaVerified() &&
        this.hasRole('PlatformAdmin'),
    );
  }

  override signOut(): Observable<void> {
    this.stagedChallenge = null;
    this.clearSession();
    return of(void 0).pipe(delay(120));
  }

  override setSession(response: AdminAuthSessionResponse): void {
    const nextState: AdminSessionState = {
      isAuthenticated: true,
      mfaVerified: response.mfaVerified,
      accessToken: response.accessToken,
      expiresAt: response.expiresAt,
      principal: response.principal,
    };
    this._session.set(nextState);
    this.persistSession(nextState);
  }

  override clearSession(): void {
    this._session.set(INITIAL_SESSION_STATE);
    this._pendingVerificationsCount.set(0);
    this._hasUnreadNotifications.set(false);
    this.removePersistedSession();
  }

  override getAccessToken(): string | null {
    return this._session().accessToken;
  }

  override getRefreshToken(): string | null {
    return null;
  }

  override refreshSession(): Observable<AdminAuthSessionResponse> {
    const current = this._session();
    if (!current.isAuthenticated || !current.principal || !current.expiresAt) {
      return this.failWith({
        status: 401,
        code: 'REFRESH_UNAVAILABLE',
        message: 'No active stub session to refresh.',
      });
    }
    return of({
      accessToken: current.accessToken,
      expiresAt: current.expiresAt,
      mfaVerified: current.mfaVerified,
      principal: current.principal,
    });
  }

  override loadCurrentAdmin(): Observable<AdminPrincipal> {
    const principal = this._session().principal;
    if (!principal) {
      return this.failWith({
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Not signed in.',
      });
    }
    return of(principal);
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

  private deriveDisplayName(email: string): string {
    const local = email.split('@')[0] ?? 'platform.admin';
    const parts = local
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1));
    return parts.length > 0 ? parts.join(' ') : 'Platform Admin';
  }

  private failWith(error: ApiErrorEnvelope): Observable<never> {
    return throwError(() => error);
  }

  private restoreSession(): AdminSessionState {
    if (typeof sessionStorage === 'undefined') {
      return INITIAL_SESSION_STATE;
    }
    try {
      const raw = sessionStorage.getItem(STUB_SESSION_STORAGE_KEY);
      if (!raw) {
        return INITIAL_SESSION_STATE;
      }
      const parsed = JSON.parse(raw) as AdminSessionState;
      if (!parsed.isAuthenticated || !parsed.expiresAt || Date.parse(parsed.expiresAt) <= Date.now()) {
        sessionStorage.removeItem(STUB_SESSION_STORAGE_KEY);
        return INITIAL_SESSION_STATE;
      }
      return parsed;
    } catch {
      return INITIAL_SESSION_STATE;
    }
  }

  private persistSession(state: AdminSessionState): void {
    if (typeof sessionStorage === 'undefined') {
      return;
    }
    try {
      sessionStorage.setItem(STUB_SESSION_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted browser contexts.
    }
  }

  private removePersistedSession(): void {
    if (typeof sessionStorage === 'undefined') {
      return;
    }
    try {
      sessionStorage.removeItem(STUB_SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
}
