import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { ToastService } from '../../core/services/toast.service';
import {
  AdminMfaSetupResponse,
  AdminSignInChallengeResponse,
  ApiErrorEnvelope,
} from '../../data/models';
import { BzIconComponent, StatusBadgeComponent } from '../../shared/components';

type AuthNoticeType = 'mfa' | 'expired' | 'unauthorized' | null;
type AuthStep = 'credentials' | 'mfa-challenge' | 'mfa-setup';

/**
 * ADM-SCR-001: Platform Admin Sign-In & Mandatory TOTP MFA Gateway (/admin/auth).
 * Strictly credential + server-verified TOTP MFA (no Google OIDC, no self-registration).
 */
@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [ReactiveFormsModule, BzIconComponent, StatusBadgeComponent],
  templateUrl: './admin-login.component.html',
  styleUrl: './admin-login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AdminAuthService);
  private readonly toast = inject(ToastService);

  protected readonly mfaRequired = environment.mfaRequired;
  protected readonly step = signal<AuthStep>('credentials');
  protected readonly showPassword = signal<boolean>(false);
  protected readonly submittingCredentials = signal<boolean>(false);
  protected readonly verifyingMfa = signal<boolean>(false);
  protected readonly loadingMfaSetup = signal<boolean>(false);
  protected readonly confirmingMfaSetup = signal<boolean>(false);
  protected readonly authError = signal<string | null>(null);
  protected readonly mfaChallenge = signal<AdminSignInChallengeResponse | null>(null);
  protected readonly mfaSetupToken = signal<string | null>(null);
  protected readonly mfaSetupData = signal<AdminMfaSetupResponse | null>(null);
  protected readonly copiedField = signal<'secret' | 'uri' | null>(null);
  protected readonly stagedEmail = signal<string>('');
  protected readonly noticeType = signal<AuthNoticeType>(null);

  protected readonly credentialsForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  protected readonly mfaForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  protected readonly mfaSetupForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  protected readonly cardTitle = computed<string>(() => {
    switch (this.step()) {
      case 'mfa-challenge':
        return 'Two-Factor Verification';
      case 'mfa-setup':
        return 'Set Up Authenticator MFA';
      default:
        return 'Admin Console Sign-In';
    }
  });

  protected readonly noticeMessage = computed<string | null>(() => {
    switch (this.noticeType()) {
      case 'expired':
        return 'Your previous administrative session expired. Re-authenticate to continue.';
      case 'unauthorized':
        return 'Platform Admin role authorization is required to access the requested route.';
      case 'mfa':
        return 'An active Platform Admin session with completed MFA verification is required.';
      default:
        return null;
    }
  });

  private returnUrl = '/admin/dashboard';
  private copyResetTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((queryMap) => {
      const rawReturnUrl = queryMap.get('returnUrl') ?? '';
      this.returnUrl =
        rawReturnUrl.startsWith('/admin/') && !rawReturnUrl.startsWith('/admin/auth')
          ? rawReturnUrl
          : '/admin/dashboard';

      if (queryMap.get('reason') === 'session_expired') {
        this.noticeType.set('expired');
      } else if (queryMap.get('reason') === 'unauthorized') {
        this.noticeType.set('unauthorized');
      } else if (queryMap.get('mfa') === 'required') {
        this.noticeType.set('mfa');
      } else {
        this.noticeType.set(null);
      }
    });

    const alreadyAuthorized =
      this.authService.isAuthenticated() &&
      !this.authService.isSessionExpired() &&
      (!environment.mfaRequired || this.authService.isMfaVerified()) &&
      this.authService.hasRole('PlatformAdmin');

    if (alreadyAuthorized) {
      void this.router.navigateByUrl(this.returnUrl);
    }
  }

  protected togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected submitCredentials(): void {
    this.authError.set(null);
    if (this.credentialsForm.invalid) {
      this.credentialsForm.markAllAsTouched();
      return;
    }

    const { email, password } = this.credentialsForm.getRawValue();
    const normalizedEmail = email.trim();
    this.submittingCredentials.set(true);

    this.authService
      .signIn({ email: normalizedEmail, password })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submittingCredentials.set(false)),
      )
      .subscribe({
        next: (challenge) => {
          this.stagedEmail.set(challenge.email ?? normalizedEmail);

          if (challenge.mfaSetupRequired) {
            const setupToken = challenge.mfaSetupToken;
            if (!setupToken) {
              this.authError.set(
                'MFA setup is required, but no setup token was returned by the server.',
              );
              return;
            }
            this.mfaChallenge.set(null);
            this.mfaSetupToken.set(setupToken);
            this.mfaSetupData.set(null);
            this.mfaSetupForm.reset({ code: '' });
            this.step.set('mfa-setup');
            this.initiateMfaSetup(setupToken);
            return;
          }

          if (challenge.mfaRequired) {
            if (!challenge.mfaChallengeToken) {
              this.authError.set(
                'MFA verification is required, but no challenge token was returned by the server.',
              );
              return;
            }
            this.mfaSetupToken.set(null);
            this.mfaSetupData.set(null);
            this.mfaChallenge.set(challenge);
            this.mfaForm.reset({ code: '' });
            this.step.set('mfa-challenge');
            return;
          }

          const adminName = this.authService.currentAdmin()?.fullName ?? 'Platform Admin';
          this.toast.success('Signed In', `Welcome back, ${adminName} (PlatformAdmin).`);
          void this.router.navigateByUrl(this.returnUrl);
        },
        error: (err: unknown) => {
          this.authError.set(this.extractErrorMessage(err, 'Sign-in could not be completed.'));
        },
      });
  }

  protected submitMfa(): void {
    this.authError.set(null);
    const challenge = this.mfaChallenge();
    if (!challenge || !challenge.mfaChallengeToken) {
      this.backToCredentials();
      return;
    }

    const rawCode = this.mfaForm.controls.code.value.replace(/\D/g, '').slice(0, 6);
    if (rawCode !== this.mfaForm.controls.code.value) {
      this.mfaForm.controls.code.setValue(rawCode);
    }

    if (this.mfaForm.invalid) {
      this.mfaForm.markAllAsTouched();
      return;
    }

    this.verifyingMfa.set(true);

    this.authService
      .verifyMfa({
        mfaChallengeToken: challenge.mfaChallengeToken,
        challengeId: challenge.challengeId,
        code: rawCode,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.verifyingMfa.set(false)),
      )
      .subscribe({
        next: (session) => {
          this.toast.success(
            'MFA Verified',
            `Signed in as ${session.principal.fullName} (PlatformAdmin).`,
          );
          void this.router.navigateByUrl(this.returnUrl);
        },
        error: (err: unknown) => {
          this.authError.set(
            this.extractErrorMessage(err, 'Invalid or expired 6-digit MFA code.'),
          );
        },
      });
  }

  protected retryMfaSetup(): void {
    const setupToken = this.mfaSetupToken();
    if (!setupToken) {
      this.backToCredentials();
      return;
    }
    this.initiateMfaSetup(setupToken);
  }

  protected submitMfaSetup(): void {
    this.authError.set(null);
    const setupToken = this.mfaSetupToken();
    if (!setupToken) {
      this.backToCredentials();
      return;
    }

    const rawCode = this.mfaSetupForm.controls.code.value.replace(/\D/g, '').slice(0, 6);
    if (rawCode !== this.mfaSetupForm.controls.code.value) {
      this.mfaSetupForm.controls.code.setValue(rawCode);
    }

    if (this.mfaSetupForm.invalid) {
      this.mfaSetupForm.markAllAsTouched();
      return;
    }

    this.confirmingMfaSetup.set(true);

    this.authService
      .confirmMfa({ setupToken, code: rawCode })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.confirmingMfaSetup.set(false)),
      )
      .subscribe({
        next: (session) => {
          this.toast.success(
            'MFA Enabled',
            `Authenticator enrolled for ${session.principal.fullName}.`,
          );
          void this.router.navigateByUrl(this.returnUrl);
        },
        error: (err: unknown) => {
          this.authError.set(
            this.extractErrorMessage(err, 'Invalid 6-digit confirmation code. Check your authenticator app and try again.'),
          );
        },
      });
  }

  protected copyToClipboard(value: string, field: 'secret' | 'uri'): void {
    if (!value) {
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(value).then(
        () => this.markCopied(field),
        () => this.fallbackCopy(value, field),
      );
      return;
    }

    this.fallbackCopy(value, field);
  }

  protected backToCredentials(): void {
    this.step.set('credentials');
    this.mfaChallenge.set(null);
    this.mfaSetupToken.set(null);
    this.mfaSetupData.set(null);
    this.copiedField.set(null);
    this.authError.set(null);
    this.mfaForm.reset({ code: '' });
    this.mfaSetupForm.reset({ code: '' });
  }

  protected hasFieldError(form: 'credentials' | 'mfa' | 'mfa-setup', controlName: string): boolean {
    const targetForm: AbstractControl =
      form === 'credentials'
        ? this.credentialsForm
        : form === 'mfa'
          ? this.mfaForm
          : this.mfaSetupForm;
    const control = targetForm.get(controlName);
    return Boolean(control && control.invalid && (control.touched || control.dirty));
  }

  private initiateMfaSetup(setupToken: string): void {
    this.authError.set(null);
    this.loadingMfaSetup.set(true);

    this.authService
      .enableMfa(setupToken)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loadingMfaSetup.set(false)),
      )
      .subscribe({
        next: (setup) => {
          this.mfaSetupData.set(setup);
        },
        error: (err: unknown) => {
          this.authError.set(
            this.extractErrorMessage(err, 'Could not initialize TOTP MFA enrollment.'),
          );
        },
      });
  }

  private markCopied(field: 'secret' | 'uri'): void {
    this.copiedField.set(field);
    if (this.copyResetTimer) {
      clearTimeout(this.copyResetTimer);
    }
    this.copyResetTimer = setTimeout(() => {
      if (this.copiedField() === field) {
        this.copiedField.set(null);
      }
    }, 2000);
  }

  private fallbackCopy(value: string, field: 'secret' | 'uri'): void {
    if (typeof document === 'undefined') {
      return;
    }
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      this.markCopied(field);
    } finally {
      document.body.removeChild(textarea);
    }
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (typeof err === 'object' && err !== null && 'message' in err) {
      const msg = (err as Partial<ApiErrorEnvelope>).message;
      if (typeof msg === 'string' && msg.trim().length > 0) {
        return msg;
      }
    }
    return fallback;
  }
}
