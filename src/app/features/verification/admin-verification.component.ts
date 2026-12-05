import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EmptyStateComponent, StatusBadgeComponent } from '../../shared/components';

/**
 * ADM-SCR-006: Business Verification & Compliance Queue (/admin/verification).
 */
@Component({
  selector: 'app-admin-verification',
  standalone: true,
  imports: [EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="ap-page-header">
      <div>
        <div class="ap-breadcrumb">
          <span>Platform Admin</span>
          <span>/</span>
          <span>Verification</span>
        </div>
        <h1 class="ap-page-title">Business Verification & Compliance Queue</h1>
        <p class="ap-page-subtitle">
          Adjudicate contractor BRN and CIDA evidence, checklists, expiries, revocations, and appeals.
        </p>
      </div>
      <app-status-badge state="Pending" customLabel="ADM-SCR-006" [showDot]="false" />
    </header>

    <section class="ap-card">
      <app-empty-state
        icon="shield"
        title="Contractor Verification Queue Ready"
        description="Scaffolded for GET /v1/admin/verification-submissions and POST /decision with independent account vs verification state."
      />
    </section>
  `,
})
export class AdminVerificationComponent {}
