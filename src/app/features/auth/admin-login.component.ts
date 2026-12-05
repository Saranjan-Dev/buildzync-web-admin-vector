import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { ToastService } from '../../core/services/toast.service';
import { AdminSignInChallengeResponse, ApiErrorEnvelope } from '../../data/models';
import { environment } from '../../../environments/environment';
import { BzIconComponent, StatusBadgeComponent } from '../../shared/components';

type AuthNoticeType = 'mfa' | 'expired' | 'unauthorized' | null;

/**
 * ADM-SCR-001: Platform Admin Sign-In & Mandatory MFA Gateway (/admin/auth).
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
export class AdminLoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AdminAuthService);
  private readonly toast = inject(ToastService);

  protected readonly mfaRequired = environment.mfaRequired;
  protected readonly showPassword = signal<boolean>(false);
  protected readonly submittingCredentials = signal<boolean>(false);
  protected readonly verifyingMfa = signal<boolean>(false);
  protected readonly authError = signal<string | null>(null);
  protected readonly mfaChallenge = signal<AdminSignInChallengeResponse | null>(null);
  protected readonly stagedEmail = signal<string>('');
  protected readonly noticeType = signal<AuthNoticeType>(null);

  protected readonly credentialsForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  protected readonly mfaForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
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

  private readonly returnUrl: string;

  constructor() {
    const queryMap = this.route.snapshot.queryParamMap;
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
    }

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
    this.submittingCredentials.set(true);

    this.authService
      .signIn({ email: email.trim(), password })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submittingCredentials.set(false)),
      )
      .subscribe({
        next: (challenge) => {
          this.stagedEmail.set(email.trim());
          if (!challenge.mfaRequired) {
            const adminName = this.authService.currentAdmin()?.fullName ?? 'Platform Admin';
            this.toast.success('Signed In', `Welcome back, ${adminName} (PlatformAdmin).`);
            void this.router.navigateByUrl(this.returnUrl);
            return;
          }
          this.mfaChallenge.set(challenge);
          this.mfaForm.reset({ code: '' });
        },
        error: (err: unknown) => {
          this.authError.set(this.extractErrorMessage(err, 'Sign-in could not be completed.'));
        },
      });
  }

  protected submitMfa(): void {
    this.authError.set(null);
    const challenge = this.mfaChallenge();
    if (!challenge) {
      this.backToCredentials();
      return;
    }

    if (this.mfaForm.invalid) {
      this.mfaForm.markAllAsTouched();
      return;
    }

    const { code } = this.mfaForm.getRawValue();
    this.verifyingMfa.set(true);

    this.authService
      .verifyMfa({ challengeId: challenge.challengeId, code: code.trim() })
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

  protected backToCredentials(): void {
    this.mfaChallenge.set(null);
    this.authError.set(null);
    this.mfaForm.reset({ code: '' });
  }

  protected hasFieldError(form: 'credentials' | 'mfa', controlName: string): boolean {
    const control =
      form === 'credentials'
        ? this.credentialsForm.get(controlName)
        : this.mfaForm.get(controlName);
    return Boolean(control && control.invalid && (control.touched || control.dirty));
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
