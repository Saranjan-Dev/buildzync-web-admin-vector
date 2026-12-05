import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BzIconComponent, StatusBadgeComponent } from '../../shared/components';

/**
 * ADM-SCR-001: Platform Admin Sign-In & Mandatory MFA Gateway (/admin/auth).
 * Strictly credential + server-verified TOTP MFA (no Google OIDC social sign-in).
 */
@Component({
  selector: 'app-admin-auth',
  standalone: true,
  imports: [BzIconComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .adm-auth-layout {
      min-height: 100vh;
      display: grid;
      grid-template-columns: minmax(320px, 0.95fr) 1.05fr;
    }

    .adm-auth-left {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: var(--space-8);
      background: linear-gradient(155deg, var(--bz-navy) 0%, var(--bz-navy-dark) 100%);
      color: #F8FAFC;
      border-bottom: 4px solid var(--bz-orange);
    }

    .adm-auth-brand {
      display: inline-flex;
      align-items: center;
      gap: var(--space-3);
      font-size: 18px;
      font-weight: 800;
    }

    .adm-auth-mark {
      width: 40px;
      height: 40px;
      border-radius: var(--bz-radius-md);
      background: linear-gradient(135deg, var(--bz-orange), var(--bz-orange-hover));
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #FFFFFF;
    }

    .adm-auth-hero h1 {
      margin: 0 0 var(--space-3);
      font-size: 30px;
      font-weight: 800;
      line-height: 1.2;
      letter-spacing: -0.02em;
    }

    .adm-auth-hero p {
      margin: 0;
      max-width: 420px;
      color: #CBD5E1;
      font-size: 14px;
    }

    .adm-auth-trust {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .adm-auth-right {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: var(--space-6);
      background-color: var(--bz-surface-muted);
    }

    .adm-auth-card {
      width: 100%;
      max-width: 440px;
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .adm-auth-card__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
    }

    .adm-auth-card__head h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 800;
      color: var(--bz-navy);
    }

    .adm-auth-notice {
      display: flex;
      align-items: flex-start;
      gap: var(--space-2);
      padding: var(--space-3);
      border-radius: var(--bz-radius-md);
      background-color: var(--bz-warning-soft);
      border: 1px solid var(--bz-warning-border);
      color: var(--bz-warning);
      font-size: 12.5px;
      font-weight: 600;
    }

    @media (max-width: 960px) {
      .adm-auth-layout {
        grid-template-columns: 1fr;
      }

      .adm-auth-left {
        display: none;
      }
    }
  `,
  template: `
    <div class="adm-auth-layout">
      <section class="adm-auth-left">
        <div class="adm-auth-brand">
          <span class="adm-auth-mark">BZ</span>
          <span>BuildZync Platform Administration</span>
        </div>

        <div class="adm-auth-hero">
          <h1>Governance & Compliance Control Plane</h1>
          <p>
            Privileged administrative portal for user account sanctions, contractor BRN/CIDA
            accreditation review, metadata-only project oversight, and immutable audit inspection.
          </p>
        </div>

        <div class="adm-auth-trust">
          <app-status-badge state="Active" customLabel="Mandatory MFA" />
          <app-status-badge state="Verified" customLabel="Server-Authorized" />
          <app-status-badge state="PlatformAdmin" customLabel="Isolated Tenant Scope" />
        </div>
      </section>

      <section class="adm-auth-right">
        <div class="ap-card adm-auth-card">
          <div class="adm-auth-card__head">
            <h2>Admin Console Sign-In</h2>
            <app-status-badge state="Pending" customLabel="ADM-SCR-001" [showDot]="false" />
          </div>

          @if (mfaRequiredNotice()) {
            <div class="adm-auth-notice" role="alert">
              <app-bz-icon name="lock" [size]="16" />
              <span>
                An active Platform Admin session with completed MFA verification is required to
                access the governance console.
              </span>
            </div>
          }

          <div class="ap-privacy-banner">
            <app-bz-icon name="shield" [size]="18" />
            <div>
              <strong>Privileged Credential + TOTP MFA Gateway:</strong>
              Authentication binds to <code>/v1/auth/sign-in</code> and
              <code>/v1/auth/mfa/verify</code>. Public registration and Google social sign-in are
              disabled for Platform Admin.
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class AdminAuthComponent {
  private readonly route = inject(ActivatedRoute);
  protected readonly mfaRequiredNotice = signal<boolean>(false);

  constructor() {
    const queryMap = this.route.snapshot.queryParamMap;
    this.mfaRequiredNotice.set(
      queryMap.get('mfa') === 'required' || queryMap.get('reason') === 'session_expired',
    );
  }
}
