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
  BackendMfaSetupResponse,
  mapAuthUserToPrincipal,
  mapCurrentUserToPrincipal,
} from '../mappers/backend-dto.mappers';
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

interface DecodedJwtClaims {
  mfaVerified: boolean;
  hasMfaClaim: boolean;
  purpose: string | null;
  role: string | null;
  exp: number | null;
}

const INITIAL_SESSION_STATE: AdminSessionState = {
  isAuthenticated: false,
  mfaVerified: false,
  accessToken: null,
  expiresAt: null,
  principal: null,
};

function decodeJwtPayload(token: string | null): DecodedJwtClaims | null {
  if (!token) {
    return null;
  }
  const parts = token.split('.');
  if (parts.length < 2) {
    return null;
  }

  try {
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = atob(padded);
    const payload = JSON.parse(json) as Record<string, unknown>;

    const rawMfa = payload['mfa_verified'];
    const hasMfaClaim = rawMfa !== undefined && rawMfa !== null;
    const mfaVerified =
      rawMfa === true ||
      (typeof rawMfa === 'string' && rawMfa.trim().toLowerCase() === 'true');

    const purpose = typeof payload['purpose'] === 'string' ? payload['purpose'] : null;
    const role = typeof payload['role'] === 'string' ? payload['role'] : null;
    const exp = typeof payload['exp'] === 'number' ? payload['exp'] : null;

    return { mfaVerified, hasMfaClaim, purpose, role, exp };
  } catch {
    return null;
  }
}

/**
 * Live HTTP implementation of AdminAuthService wired to BuildZync.Api `/api/v1/auth/*` and `/api/v1/me/mfa/*`.
 */
@Injectable()
export class HttpAdminAuthService extends AdminAuthService {
  private readonly api = inject(ApiService);
  private readonly _session = signal<AdminSessionState>(INITIAL_SESSION_STATE);
  private readonly _refreshToken = signal<string | null>(null);
  private readonly _refreshExpiresAt = signal<string | null>(null);
  private readonly _pendingVerificationsCount = signal<number>(0);
  private readonly _hasUnreadNotifications = signal<boolean>(false);
  private serverSessionValidated = false;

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

          if (authResponse.mfaRequired) {
            this.clearSession();
            return of<AdminSignInChallengeResponse>({
              challengeId: authResponse.mfaChallengeId ?? '',
              mfaRequired: true,
              mfaSetupRequired: false,
              mfaChallengeToken: authResponse.mfaChallengeToken ?? null,
              mfaSetupToken: null,
              expiresAt:
                authResponse.mfaChallengeExpiresAt ??
                new Date(Date.now() + 5 * 60_000).toISOString(),
              email: authResponse.user.email,
              fullName: authResponse.user.fullName,
            });
          }

          if (authResponse.mfaSetupRequired) {
            this.clearSession();
            return of<AdminSignInChallengeResponse>({
              challengeId: '',
              mfaRequired: false,
              mfaSetupRequired: true,
              mfaChallengeToken: null,
              mfaSetupToken: authResponse.mfaSetupToken ?? null,
              expiresAt:
                authResponse.mfaChallengeExpiresAt ??
                new Date(Date.now() + 10 * 60_000).toISOString(),
              email: authResponse.user.email,
              fullName: authResponse.user.fullName,
            });
          }

          this.applyAuthResponse(authResponse);

          return this.loadCurrentAdmin().pipe(
            catchError(() => of(mapAuthUserToPrincipal(authResponse.user))),
            map(
              (): AdminSignInChallengeResponse => ({
                challengeId: '',
                mfaRequired: false,
                mfaSetupRequired: false,
                mfaChallengeToken: null,
                mfaSetupToken: null,
                expiresAt: authResponse.accessTokenExpiresAt ?? '',
                email: authResponse.user.email,
                fullName: authResponse.user.fullName,
              }),
            ),
          );
        }),
      );
  }

  override verifyMfa(request: AdminMfaVerifyRequest): Observable<AdminAuthSessionResponse> {
    if (!request.mfaChallengeToken) {
      return throwError(
        (): ApiErrorEnvelope => ({
          status: 401,
          code: 'CHALLENGE_EXPIRED',
          message: 'MFA challenge token is missing or expired. Please sign in again.',
        }),
      );
    }

    const anonymousCtx = new HttpContext().set(SKIP_AUTH_HEADER, true);
    return this.api
      .post<
        BackendAuthResponse,
        {
          mfaChallengeToken: string;
          challengeId?: string;
          code: string;
          clientLabel: string;
        }
      >(
        ADMIN_API_ENDPOINTS.auth.mfaVerify,
        {
          mfaChallengeToken: request.mfaChallengeToken,
          challengeId: request.challengeId || undefined,
          code: request.code.trim(),
          clientLabel: CLIENT_LABEL,
        },
        { context: anonymousCtx },
      )
      .pipe(
        switchMap((authResponse) => this.finalizeVerifiedAuthResponse(authResponse)),
      );
  }

  override enableMfa(setupToken: string): Observable<AdminMfaSetupResponse> {
    if (!setupToken) {
      return throwError(
        (): ApiErrorEnvelope => ({
          status: 401,
          code: 'INVALID_MFA_SETUP_TOKEN',
          message: 'MFA setup session is missing or expired. Please sign in again.',
        }),
      );
    }

    const setupCtx = new HttpContext().set(SKIP_AUTH_HEADER, true);
    return this.api
      .post<BackendMfaSetupResponse, Record<string, never>>(
        ADMIN_API_ENDPOINTS.auth.mfaEnable,
        {},
        {
          headers: { Authorization: `Bearer ${setupToken}` },
          context: setupCtx,
        },
      )
      .pipe(
        map((dto) => ({
          setupId: dto.setupId,
          secret: dto.secret,
          otpauthUri: dto.otpauthUri,
          expiresAt: dto.expiresAt,
          issuer: dto.issuer ?? 'BuildZync',
          algorithm: dto.algorithm ?? 'SHA1',
          digits: dto.digits ?? 6,
          periodSeconds: dto.periodSeconds ?? 30,
        })),
      );
  }

  override confirmMfa(request: AdminMfaConfirmRequest): Observable<AdminAuthSessionResponse> {
    if (!request.setupToken) {
      return throwError(
        (): ApiErrorEnvelope => ({
          status: 401,
          code: 'INVALID_MFA_SETUP_TOKEN',
          message: 'MFA setup session is missing or expired. Please sign in again.',
        }),
      );
    }

    const setupCtx = new HttpContext().set(SKIP_AUTH_HEADER, true);
    return this.api
      .post<BackendAuthResponse, { code: string; clientLabel: string }>(
        ADMIN_API_ENDPOINTS.auth.mfaConfirm,
        {
          code: request.code.trim(),
          clientLabel: CLIENT_LABEL,
        },
        {
          headers: { Authorization: `Bearer ${request.setupToken}` },
          context: setupCtx,
        },
      )
      .pipe(
        switchMap((authResponse) => this.finalizeVerifiedAuthResponse(authResponse)),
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
        map((me) => {
          const jwtClaims = decodeJwtPayload(this._session().accessToken);
          const mfaVerified =
            me.mfaVerified !== undefined
              ? Boolean(me.mfaVerified)
              : Boolean(jwtClaims?.mfaVerified);
          const principal = mapCurrentUserToPrincipal(me, this._session().principal);
          return {
            ...principal,
            mfaVerified,
          };
        }),
        tap((principal) => {
          const current = this._session();
          if (current.isAuthenticated) {
            const nextState: AdminSessionState = {
              ...current,
              mfaVerified: principal.mfaVerified,
              principal,
            };
            this._session.set(nextState);
            this.persistSession(nextState);
            this.serverSessionValidated = true;
          }
        }),
      );
  }

  override ensureSessionVerified(): Observable<boolean> {
    if (!this.isAuthenticated() || this.isSessionExpired()) {
      return of(false);
    }

    if (this.serverSessionValidated) {
      return of(this.isMfaVerified() && this.hasRole('PlatformAdmin'));
    }

    const jwtClaims = decodeJwtPayload(this._session().accessToken);
    const jwtUnexpired = jwtClaims !== null && (!jwtClaims.exp || jwtClaims.exp * 1000 > Date.now());
    if (jwtUnexpired && jwtClaims.hasMfaClaim && !jwtClaims.mfaVerified) {
      return of(false);
    }

    return this.loadCurrentAdmin().pipe(
      map(() => this.isMfaVerified() && this.hasRole('PlatformAdmin')),
      catchError((err: unknown) => {
        const status =
          typeof err === 'object' && err !== null && 'status' in err
            ? Number((err as Partial<ApiErrorEnvelope>).status)
            : 0;
        if (status === 401 || status === 403) {
          this.clearSession();
          return of(false);
        }

        return of(
          Boolean(
            jwtUnexpired &&
              jwtClaims?.hasMfaClaim &&
              jwtClaims.mfaVerified &&
              this.hasRole('PlatformAdmin'),
          ),
        );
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
    this.serverSessionValidated = false;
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

  private finalizeVerifiedAuthResponse(
    authResponse: BackendAuthResponse,
  ): Observable<AdminAuthSessionResponse> {
    if (authResponse.user.role !== 'PlatformAdmin') {
      this.clearSession();
      const forbidden: ApiErrorEnvelope = {
        status: 403,
        code: 'PLATFORM_ADMIN_REQUIRED',
        message: 'Access restricted: only PlatformAdmin accounts can sign in to the Admin Console.',
      };
      return throwError(() => forbidden);
    }

    const sessionResponse = this.applyAuthResponse(authResponse);
    return this.loadCurrentAdmin().pipe(
      catchError(() => of(sessionResponse.principal)),
      map((principal) => ({
        accessToken: this._session().accessToken ?? sessionResponse.accessToken,
        expiresAt: this._session().expiresAt ?? sessionResponse.expiresAt,
        mfaVerified: this._session().mfaVerified,
        principal,
      })),
    );
  }

  private applyAuthResponse(authResponse: BackendAuthResponse): AdminAuthSessionResponse {
    if (!authResponse.accessToken || !authResponse.refreshToken) {
      const incomplete: ApiErrorEnvelope = {
        status: 401,
        code: 'INCOMPLETE_AUTH_SESSION',
        message: 'Server did not return a complete JWT access and refresh token session.',
      };
      throw incomplete;
    }

    const jwtClaims = decodeJwtPayload(authResponse.accessToken);
    const mfaVerified =
      jwtClaims && jwtClaims.hasMfaClaim
        ? (jwtClaims.purpose === null || jwtClaims.purpose === 'access') && jwtClaims.mfaVerified
        : Boolean(authResponse.user.mfaVerified);

    const existingPrincipal = this._session().principal;
    const mappedPrincipal = mapAuthUserToPrincipal(authResponse.user);
    const principal: AdminPrincipal = existingPrincipal
      ? {
          ...mappedPrincipal,
          phone: existingPrincipal.phone,
          avatarUrl: existingPrincipal.avatarUrl,
          tokenVersion: existingPrincipal.tokenVersion,
          mfaVerified,
        }
      : {
          ...mappedPrincipal,
          mfaVerified,
        };

    const expiresAt = authResponse.accessTokenExpiresAt ?? new Date(Date.now() + 15 * 60_000).toISOString();
    const refreshExpiresAt =
      authResponse.refreshTokenExpiresAt ?? new Date(Date.now() + 14 * 86_400_000).toISOString();

    this.serverSessionValidated = false;
    this._refreshToken.set(authResponse.refreshToken);
    this._refreshExpiresAt.set(refreshExpiresAt);

    const sessionResponse: AdminAuthSessionResponse = {
      accessToken: authResponse.accessToken,
      expiresAt,
      mfaVerified,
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

      const jwtClaims = decodeJwtPayload(parsed.accessToken);
      if (jwtClaims?.purpose === 'mfa_challenge' || jwtClaims?.purpose === 'mfa_setup') {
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

      const mfaVerified =
        jwtClaims && jwtClaims.hasMfaClaim
          ? jwtClaims.mfaVerified
          : Boolean(parsed.mfaVerified);

      this.serverSessionValidated = false;
      this._refreshToken.set(parsed.refreshToken);
      this._refreshExpiresAt.set(parsed.refreshExpiresAt ?? null);
      this._session.set({
        isAuthenticated: true,
        mfaVerified,
        accessToken: parsed.accessToken,
        expiresAt: parsed.expiresAt ?? null,
        principal: {
          ...parsed.principal,
          mfaVerified,
        },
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
