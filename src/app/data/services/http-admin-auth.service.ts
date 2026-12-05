import { HttpContext } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, of, switchMap, tap, throwError } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { SKIP_AUTH_HEADER } from '../../core/http/auth.interceptor';
import {
  BackendAuthResponse,
  BackendCommandReceipt,
  BackendCurrentUserResponse,
  mapAuthUserToPrincipal,
  mapCurrentUserToPrincipal,
} from '../mappers/backend-dto.mappers';
import {
  AdminAuthSessionResponse,
  AdminMfaVerifyRequest,
  AdminPrincipal,
  AdminSessionState,
  AdminSignInChallengeResponse,
  AdminSignInRequest,
  ApiErrorEnvelope,
  SystemRole,
} from '../models';

const LIVE_SESSION_STORAGE_KEY = 'bz_admin_live_session_v1';
const CLIENT_LABEL = 'BuildZync.WebAdmin';

interface PersistedAdminSession {
  accessToken: string;
  expiresAt: string;
  refreshToken: string;
  refreshExpiresAt: string;
  mfaVerified: boolean;
  principal: AdminPrincipal;
}

const INITIAL_SESSION_STATE: AdminSessionState = {
  isAuthenticated: false,
  mfaVerified: false,
  accessToken: null,
  expiresAt: null,
  principal: null,
};

/**
 * Live HTTP implementation of AdminAuthService wired to BuildZync.Api `/api/v1/auth/*` endpoints.
 */
@Injectable()
export class HttpAdminAuthService extends AdminAuthService {
  private readonly api = inject(ApiService);
  private readonly _session = signal<AdminSessionState>(INITIAL_SESSION_STATE);
  private readonly _refreshToken = signal<string | null>(null);
  private readonly _refreshExpiresAt = signal<string | null>(null);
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

  constructor() {
    super();
    this.restorePersistedSession();
  }

  override signIn(request: AdminSignInRequest): Observable<AdminSignInChallengeResponse> {
    const anonymousCtx = new HttpContext().set(SKIP_AUTH_HEADER, true);

    return this.api
      .post<
        BackendAuthResponse,
        { email: string; password: string; clientLabel: string }
      >(
        ADMIN_API_ENDPOINTS.auth.login,
        {
          email: request.email.trim(),
          password: request.password,
          clientLabel: CLIENT_LABEL,
        },
        { context: anonymousCtx },
      )
      .pipe(
        switchMap((authResponse) => {
          if (authResponse.user.role !== 'PlatformAdmin') {
            this.clearSession();
            const forbidden: ApiErrorEnvelope = {
              status: 403,
              code: 'PLATFORM_ADMIN_REQUIRED',
              message:
                'Access restricted: only PlatformAdmin accounts can sign in to the Admin Console.',
            };
            return throwError(() => forbidden);
          }

          this.applyAuthResponse(authResponse);

          return this.loadCurrentAdmin().pipe(
            catchError(() => of(mapAuthUserToPrincipal(authResponse.user))),
            map(
              (): AdminSignInChallengeResponse => ({
                challengeId: '',
                mfaRequired: false,
                expiresAt: authResponse.accessTokenExpiresAt,
              }),
            ),
          );
        }),
      );
  }

  override verifyMfa(_request: AdminMfaVerifyRequest): Observable<AdminAuthSessionResponse> {
    const current = this._session();
    if (current.isAuthenticated && current.principal && current.expiresAt) {
      return of({
        accessToken: current.accessToken,
        expiresAt: current.expiresAt,
        mfaVerified: current.mfaVerified,
        principal: current.principal,
      });
    }

    return throwError(
      (): ApiErrorEnvelope => ({
        status: 401,
        code: 'CHALLENGE_EXPIRED',
        message: 'Authentication session expired. Please sign in with your credentials.',
      }),
    );
  }

  override refreshSession(): Observable<AdminAuthSessionResponse> {
    const refreshToken = this._refreshToken();
    if (!refreshToken) {
      return throwError(
        (): ApiErrorEnvelope => ({
          status: 401,
          code: 'MISSING_REFRESH_TOKEN',
          message: 'No active refresh token available.',
        }),
      );
    }

    const anonymousCtx = new HttpContext().set(SKIP_AUTH_HEADER, true);
    return this.api
      .post<
        BackendAuthResponse,
        { refreshToken: string; clientLabel: string }
      >(
        ADMIN_API_ENDPOINTS.auth.refresh,
        { refreshToken, clientLabel: CLIENT_LABEL },
        { context: anonymousCtx },
      )
      .pipe(
        switchMap((authResponse) => {
          if (authResponse.user.role !== 'PlatformAdmin') {
            this.clearSession();
            const forbidden: ApiErrorEnvelope = {
              status: 403,
              code: 'PLATFORM_ADMIN_REQUIRED',
              message: 'PlatformAdmin role is required for this session.',
            };
            return throwError(() => forbidden);
          }

          const sessionResponse = this.applyAuthResponse(authResponse);
          return of(sessionResponse);
        }),
      );
  }

  override loadCurrentAdmin(): Observable<AdminPrincipal> {
    return this.api
      .get<BackendCurrentUserResponse>(ADMIN_API_ENDPOINTS.auth.me)
      .pipe(
        map((me) => mapCurrentUserToPrincipal(me, this._session().principal)),
        tap((principal) => {
          const current = this._session();
          if (current.isAuthenticated) {
            const nextState: AdminSessionState = {
              ...current,
              principal,
            };
            this._session.set(nextState);
            this.persistSession(nextState);
          }
        }),
      );
  }

  override signOut(): Observable<void> {
    const refreshToken = this._refreshToken();
    const request$: Observable<void> = this._session().accessToken
      ? this.api
          .post<BackendCommandReceipt, { refreshToken?: string }>(
            ADMIN_API_ENDPOINTS.auth.logout,
            refreshToken ? { refreshToken } : {},
          )
          .pipe(map(() => undefined))
      : of(undefined);

    return request$.pipe(
      catchError(() => of(undefined)),
      finalize(() => this.clearSession()),
    );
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
    this._refreshToken.set(null);
    this._refreshExpiresAt.set(null);
    this._pendingVerificationsCount.set(0);
    this._hasUnreadNotifications.set(false);
    this.removePersistedSession();
  }

  override getAccessToken(): string | null {
    return this._session().accessToken;
  }

  override getRefreshToken(): string | null {
    return this._refreshToken();
  }

  override hasRole(role: SystemRole): boolean {
    return this._session().principal?.role === role;
  }

  override isSessionExpired(): boolean {
    const refreshExpiresAt = this._refreshExpiresAt();
    if (refreshExpiresAt && this._refreshToken()) {
      const refreshMs = Date.parse(refreshExpiresAt);
      if (!Number.isNaN(refreshMs) && refreshMs > Date.now()) {
        return false;
      }
    }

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

  private applyAuthResponse(authResponse: BackendAuthResponse): AdminAuthSessionResponse {
    const existingPrincipal = this._session().principal;
    const mappedPrincipal = mapAuthUserToPrincipal(authResponse.user);
    const principal: AdminPrincipal = existingPrincipal
      ? {
          ...mappedPrincipal,
          phone: existingPrincipal.phone,
          avatarUrl: existingPrincipal.avatarUrl,
          tokenVersion: existingPrincipal.tokenVersion,
        }
      : mappedPrincipal;

    this._refreshToken.set(authResponse.refreshToken);
    this._refreshExpiresAt.set(authResponse.refreshTokenExpiresAt);

    const sessionResponse: AdminAuthSessionResponse = {
      accessToken: authResponse.accessToken,
      expiresAt: authResponse.accessTokenExpiresAt,
      mfaVerified: true,
      principal,
    };

    this.setSession(sessionResponse);
    return sessionResponse;
  }

  private restorePersistedSession(): void {
    if (typeof sessionStorage === 'undefined') {
      return;
    }
    try {
      const raw = sessionStorage.getItem(LIVE_SESSION_STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as Partial<PersistedAdminSession>;
      if (!parsed.accessToken || !parsed.refreshToken || !parsed.principal) {
        this.removePersistedSession();
        return;
      }

      const refreshExpMs = parsed.refreshExpiresAt ? Date.parse(parsed.refreshExpiresAt) : NaN;
      const accessExpMs = parsed.expiresAt ? Date.parse(parsed.expiresAt) : NaN;
      const refreshValid = !Number.isNaN(refreshExpMs) && refreshExpMs > Date.now();
      const accessValid = !Number.isNaN(accessExpMs) && accessExpMs > Date.now();

      if (!refreshValid && !accessValid) {
        this.removePersistedSession();
        return;
      }

      this._refreshToken.set(parsed.refreshToken);
      this._refreshExpiresAt.set(parsed.refreshExpiresAt ?? null);
      this._session.set({
        isAuthenticated: true,
        mfaVerified: parsed.mfaVerified ?? true,
        accessToken: parsed.accessToken,
        expiresAt: parsed.expiresAt ?? null,
        principal: parsed.principal,
      });
    } catch {
      this.removePersistedSession();
    }
  }

  private persistSession(state: AdminSessionState): void {
    if (typeof sessionStorage === 'undefined') {
      return;
    }
    if (!state.accessToken || !state.principal || !this._refreshToken()) {
      return;
    }
    try {
      const payload: PersistedAdminSession = {
        accessToken: state.accessToken,
        expiresAt: state.expiresAt ?? new Date().toISOString(),
        refreshToken: this._refreshToken() ?? '',
        refreshExpiresAt: this._refreshExpiresAt() ?? new Date().toISOString(),
        mfaVerified: state.mfaVerified,
        principal: state.principal,
      };
      sessionStorage.setItem(LIVE_SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in restricted browser contexts.
    }
  }

  private removePersistedSession(): void {
    if (typeof sessionStorage === 'undefined') {
      return;
    }
    try {
      sessionStorage.removeItem(LIVE_SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
}
