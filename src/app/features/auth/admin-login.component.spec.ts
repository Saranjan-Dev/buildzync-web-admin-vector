import { Component } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { adminAuthGuard } from '../../core/guards';
import { adminAuthInterceptor } from '../../core/http/auth.interceptor';
import { HttpAdminAuthService } from '../../data/services/http-admin-auth.service';
import { AdminLoginComponent } from './admin-login.component';

@Component({
  selector: 'app-test-dashboard-stub',
  standalone: true,
  template: '<p>Dashboard Stub</p>',
})
class DashboardStubComponent {}

@Component({
  selector: 'app-test-users-stub',
  standalone: true,
  template: '<p>Users Stub</p>',
})
class UsersStubComponent {}

function makeJwt(claims: Record<string, unknown>): string {
  const encode = (obj: Record<string, unknown>) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}.sig`;
}

describe('AdminLoginComponent & MFA Flow', () => {
  let httpMock: HttpTestingController;
  let router: Router;
  let authService: AdminAuthService;

  const futureIso = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

  beforeEach(async () => {
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([adminAuthInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'admin/auth', component: AdminLoginComponent },
          {
            path: 'admin/dashboard',
            component: DashboardStubComponent,
            canActivate: [adminAuthGuard],
          },
          {
            path: 'admin/users',
            component: UsersStubComponent,
            canActivate: [adminAuthGuard],
          },
        ]),
        { provide: AdminAuthService, useClass: HttpAdminAuthService },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    authService = TestBed.inject(AdminAuthService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('renders /admin/auth?mfa=required&returnUrl=%2Fadmin%2Fdashboard with the MFA notice banner', async () => {
    const harness = await RouterTestingHarness.create();
    const instance = await harness.navigateByUrl(
      '/admin/auth?mfa=required&returnUrl=%2Fadmin%2Fdashboard',
      AdminLoginComponent,
    );

    expect(instance).toBeTruthy();
    const el: HTMLElement = harness.routeNativeElement!;
    expect(el.textContent).toContain('Admin Console Sign-In');
    expect(el.textContent).toContain(
      'An active Platform Admin session with completed MFA verification is required.',
    );
    expect(el.querySelector('#adm-email')).toBeTruthy();
    expect(el.querySelector('#adm-password')).toBeTruthy();
  });

  it('completes Step 1 -> Step 2a (mfaRequired: true -> /auth/mfa/verify) and navigates to returnUrl', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/auth?mfa=required&returnUrl=%2Fadmin%2Fusers', AdminLoginComponent);
    const el: HTMLElement = harness.routeNativeElement!;

    const emailInput = el.querySelector<HTMLInputElement>('#adm-email')!;
    const passwordInput = el.querySelector<HTMLInputElement>('#adm-password')!;
    emailInput.value = 'admin@buildzync.lk';
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'AdminPass123!';
    passwordInput.dispatchEvent(new Event('input'));
    harness.detectChanges();

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();

    const loginReq = httpMock.expectOne('http://localhost:5204/api/v1/auth/login');
    expect(loginReq.request.method).toBe('POST');
    expect(loginReq.request.headers.has('Authorization')).toBe(false);
    loginReq.flush({
      accessToken: null,
      accessTokenExpiresAt: null,
      refreshToken: null,
      refreshTokenExpiresAt: null,
      tokenType: 'Bearer',
      mfaRequired: true,
      mfaSetupRequired: false,
      mfaChallengeToken: 'chl-jwt-token',
      mfaSetupToken: null,
      mfaChallengeId: 'mfa_123',
      mfaChallengeExpiresAt: futureIso(5),
      user: {
        userId: 'usr_admin',
        email: 'admin@buildzync.lk',
        fullName: 'Platform Admin',
        role: 'PlatformAdmin',
        userCategory: 'PLATFORM_ADMIN',
        accountState: 'Active',
        preferredLocale: 'en',
        emailVerified: true,
        mfaEnabled: true,
        mfaVerified: false,
      },
    });
    harness.detectChanges();

    expect(el.textContent).toContain('Two-Factor Verification');
    const codeInput = el.querySelector<HTMLInputElement>('#adm-mfa-code')!;
    expect(codeInput).toBeTruthy();
    codeInput.value = '123456';
    codeInput.dispatchEvent(new Event('input'));
    harness.detectChanges();

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();

    const verifyReq = httpMock.expectOne('http://localhost:5204/api/v1/auth/mfa/verify');
    expect(verifyReq.request.method).toBe('POST');
    expect(verifyReq.request.headers.has('Authorization')).toBe(false);
    expect(verifyReq.request.body).toMatchObject({
      mfaChallengeToken: 'chl-jwt-token',
      challengeId: 'mfa_123',
      code: '123456',
    });

    const verifiedJwt = makeJwt({
      sub: 'usr_admin',
      role: 'PlatformAdmin',
      purpose: 'access',
      mfa_verified: 'true',
      exp: Math.floor(Date.now() / 1000) + 900,
    });

    verifyReq.flush({
      accessToken: verifiedJwt,
      accessTokenExpiresAt: futureIso(15),
      refreshToken: 'refresh-token-abc',
      refreshTokenExpiresAt: futureIso(1440),
      tokenType: 'Bearer',
      user: {
        userId: 'usr_admin',
        email: 'admin@buildzync.lk',
        fullName: 'Platform Admin',
        role: 'PlatformAdmin',
        userCategory: 'PLATFORM_ADMIN',
        accountState: 'Active',
        preferredLocale: 'en',
        emailVerified: true,
        mfaEnabled: true,
        mfaVerified: true,
      },
    });

    const meReq = httpMock.expectOne('http://localhost:5204/api/v1/auth/me');
    expect(meReq.request.method).toBe('GET');
    expect(meReq.request.headers.get('Authorization')).toBe(`Bearer ${verifiedJwt}`);
    meReq.flush({
      userId: 'usr_admin',
      email: 'admin@buildzync.lk',
      fullName: 'Platform Admin',
      role: 'PlatformAdmin',
      userCategory: 'PLATFORM_ADMIN',
      accountState: 'Active',
      preferredLocale: 'en',
      emailVerified: true,
      mfaEnabled: true,
      mfaVerified: true,
      createdAt: futureIso(-1000),
    });

    await harness.fixture.whenStable();
    expect(authService.isAuthenticated()).toBe(true);
    expect(authService.isMfaVerified()).toBe(true);
    expect(authService.getRefreshToken()).toBe('refresh-token-abc');
    expect(router.url).toBe('/admin/users');
  });

  it('completes Step 1 -> Step 2b (mfaSetupRequired: true -> /me/mfa/enable -> /me/mfa/confirm) and navigates to /admin/dashboard', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/auth?mfa=required&returnUrl=%2Fadmin%2Fdashboard', AdminLoginComponent);
    const el: HTMLElement = harness.routeNativeElement!;

    const emailInput = el.querySelector<HTMLInputElement>('#adm-email')!;
    const passwordInput = el.querySelector<HTMLInputElement>('#adm-password')!;
    emailInput.value = 'newadmin@buildzync.lk';
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'AdminPass123!';
    passwordInput.dispatchEvent(new Event('input'));
    harness.detectChanges();

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();

    const loginReq = httpMock.expectOne('http://localhost:5204/api/v1/auth/login');
    loginReq.flush({
      accessToken: null,
      accessTokenExpiresAt: null,
      refreshToken: null,
      refreshTokenExpiresAt: null,
      tokenType: 'Bearer',
      mfaRequired: false,
      mfaSetupRequired: true,
      mfaChallengeToken: null,
      mfaSetupToken: 'setup-jwt-token',
      mfaChallengeId: null,
      mfaChallengeExpiresAt: futureIso(10),
      user: {
        userId: 'usr_newadmin',
        email: 'newadmin@buildzync.lk',
        fullName: 'New Admin',
        role: 'PlatformAdmin',
        userCategory: 'PLATFORM_ADMIN',
        accountState: 'Active',
        preferredLocale: 'en',
        emailVerified: true,
        mfaEnabled: false,
        mfaVerified: false,
      },
    });
    harness.detectChanges();

    const enableReq = httpMock.expectOne('http://localhost:5204/api/v1/me/mfa/enable');
    expect(enableReq.request.method).toBe('POST');
    expect(enableReq.request.headers.get('Authorization')).toBe('Bearer setup-jwt-token');
    enableReq.flush({
      setupId: 'mfs_001',
      secret: 'JBSWY3DPEHPK3PXP',
      otpauthUri: 'otpauth://totp/BuildZync:newadmin@buildzync.lk?secret=JBSWY3DPEHPK3PXP&issuer=BuildZync',
      expiresAt: futureIso(10),
      issuer: 'BuildZync',
      algorithm: 'SHA1',
      digits: 6,
      periodSeconds: 30,
    });
    harness.detectChanges();

    expect(el.textContent).toContain('Set Up Authenticator MFA');
    expect(el.textContent).toContain('JBSWY3DPEHPK3PXP');
    expect(el.textContent).toContain('otpauth://totp/BuildZync:newadmin@buildzync.lk');

    const setupCodeInput = el.querySelector<HTMLInputElement>('#adm-mfa-setup-code')!;
    setupCodeInput.value = '654321';
    setupCodeInput.dispatchEvent(new Event('input'));
    harness.detectChanges();

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();

    const confirmReq = httpMock.expectOne('http://localhost:5204/api/v1/me/mfa/confirm');
    expect(confirmReq.request.method).toBe('POST');
    expect(confirmReq.request.headers.get('Authorization')).toBe('Bearer setup-jwt-token');
    expect(confirmReq.request.body).toMatchObject({ code: '654321' });

    const verifiedJwt = makeJwt({
      sub: 'usr_newadmin',
      role: 'PlatformAdmin',
      purpose: 'access',
      mfa_verified: 'true',
      exp: Math.floor(Date.now() / 1000) + 900,
    });

    confirmReq.flush({
      accessToken: verifiedJwt,
      accessTokenExpiresAt: futureIso(15),
      refreshToken: 'refresh-token-new',
      refreshTokenExpiresAt: futureIso(1440),
      tokenType: 'Bearer',
      user: {
        userId: 'usr_newadmin',
        email: 'newadmin@buildzync.lk',
        fullName: 'New Admin',
        role: 'PlatformAdmin',
        userCategory: 'PLATFORM_ADMIN',
        accountState: 'Active',
        preferredLocale: 'en',
        emailVerified: true,
        mfaEnabled: true,
        mfaVerified: true,
      },
    });

    const meReq = httpMock.expectOne('http://localhost:5204/api/v1/auth/me');
    meReq.flush({
      userId: 'usr_newadmin',
      email: 'newadmin@buildzync.lk',
      fullName: 'New Admin',
      role: 'PlatformAdmin',
      userCategory: 'PLATFORM_ADMIN',
      accountState: 'Active',
      preferredLocale: 'en',
      emailVerified: true,
      mfaEnabled: true,
      mfaVerified: true,
      createdAt: futureIso(-1000),
    });

    await harness.fixture.whenStable();
    expect(authService.isMfaVerified()).toBe(true);
    expect(router.url).toBe('/admin/dashboard');
  });

  it('shows inline error on 401 from /auth/mfa/verify without redirecting away from /admin/auth', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/auth?mfa=required&returnUrl=%2Fadmin%2Fdashboard', AdminLoginComponent);
    const el: HTMLElement = harness.routeNativeElement!;

    const emailInput = el.querySelector<HTMLInputElement>('#adm-email')!;
    const passwordInput = el.querySelector<HTMLInputElement>('#adm-password')!;
    emailInput.value = 'admin@buildzync.lk';
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'AdminPass123!';
    passwordInput.dispatchEvent(new Event('input'));
    harness.detectChanges();

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    httpMock.expectOne('http://localhost:5204/api/v1/auth/login').flush({
      accessToken: null,
      accessTokenExpiresAt: null,
      refreshToken: null,
      refreshTokenExpiresAt: null,
      tokenType: 'Bearer',
      mfaRequired: true,
      mfaSetupRequired: false,
      mfaChallengeToken: 'chl-jwt-token',
      mfaSetupToken: null,
      mfaChallengeId: 'mfa_123',
      mfaChallengeExpiresAt: futureIso(5),
      user: {
        userId: 'usr_admin',
        email: 'admin@buildzync.lk',
        fullName: 'Platform Admin',
        role: 'PlatformAdmin',
        userCategory: 'PLATFORM_ADMIN',
        accountState: 'Active',
        preferredLocale: 'en',
        emailVerified: true,
        mfaEnabled: true,
      },
    });
    harness.detectChanges();

    const codeInput = el.querySelector<HTMLInputElement>('#adm-mfa-code')!;
    codeInput.value = '999999';
    codeInput.dispatchEvent(new Event('input'));
    harness.detectChanges();

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    httpMock.expectOne('http://localhost:5204/api/v1/auth/mfa/verify').flush(
      {
        title: 'Unauthorized',
        status: 401,
        detail: 'Invalid or expired 6-digit authenticator code.',
        errorCode: 'INVALID_MFA_CODE',
      },
      { status: 401, statusText: 'Unauthorized' },
    );
    harness.detectChanges();

    expect(router.url).toContain('/admin/auth');
    expect(el.textContent).toContain('Invalid or expired 6-digit authenticator code.');
  });

  it('adminAuthGuard blocks unverified JWT sessions and allows MFA-verified sessions via /auth/me', async () => {
    const unverifiedJwt = makeJwt({
      sub: 'usr_admin',
      role: 'PlatformAdmin',
      purpose: 'access',
      mfa_verified: 'false',
      exp: Math.floor(Date.now() / 1000) + 900,
    });

    authService.setSession({
      accessToken: unverifiedJwt,
      expiresAt: futureIso(15),
      mfaVerified: false,
      principal: {
        id: 'usr_admin',
        fullName: 'Platform Admin',
        email: 'admin@buildzync.lk',
        phone: '',
        role: 'PlatformAdmin',
        mfaEnabled: true,
        mfaVerified: false,
        tokenVersion: 1,
        preferredLocale: 'en',
        avatarUrl: null,
        lastLoginAt: futureIso(-1),
        failedLoginAttempts: 0,
      },
    });

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/dashboard');
    await harness.fixture.whenStable();
    expect(router.url).toBe('/admin/auth?mfa=required&returnUrl=%2Fadmin%2Fdashboard');

    // Now set a live MFA-verified JWT and confirm adminAuthGuard validates against /auth/me
    const verifiedJwt = makeJwt({
      sub: 'usr_admin',
      role: 'PlatformAdmin',
      purpose: 'access',
      mfa_verified: 'true',
      exp: Math.floor(Date.now() / 1000) + 900,
    });
    authService.setSession({
      accessToken: verifiedJwt,
      expiresAt: futureIso(15),
      mfaVerified: true,
      principal: {
        id: 'usr_admin',
        fullName: 'Platform Admin',
        email: 'admin@buildzync.lk',
        phone: '',
        role: 'PlatformAdmin',
        mfaEnabled: true,
        mfaVerified: true,
        tokenVersion: 1,
        preferredLocale: 'en',
        avatarUrl: null,
        lastLoginAt: futureIso(-1),
        failedLoginAttempts: 0,
      },
    });

    const navPromise = harness.navigateByUrl('/admin/dashboard');
    await new Promise((resolve) => setTimeout(resolve, 0));
    const meReq = httpMock.expectOne('http://localhost:5204/api/v1/auth/me');
    meReq.flush({
      userId: 'usr_admin',
      email: 'admin@buildzync.lk',
      fullName: 'Platform Admin',
      role: 'PlatformAdmin',
      userCategory: 'PLATFORM_ADMIN',
      accountState: 'Active',
      preferredLocale: 'en',
      emailVerified: true,
      mfaEnabled: true,
      mfaVerified: true,
      createdAt: futureIso(-1000),
    });
    await navPromise;
    expect(router.url).toBe('/admin/dashboard');
  });
});
