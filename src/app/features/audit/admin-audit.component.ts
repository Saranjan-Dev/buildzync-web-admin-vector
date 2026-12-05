import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EmptyStateComponent, StatusBadgeComponent } from '../../shared/components';

/**
 * ADM-SCR-008: Platform Audit & Governance Log (/admin/audit).
 */
@Component({
  selector: 'app-admin-audit',
  standalone: true,
  imports: [EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="ap-page-header">
      <div>
        <div class="ap-breadcrumb">
          <span>Platform Admin</span>
          <span>/</span>
          <span>Audit Log</span>
        </div>
        <h1 class="ap-page-title">Platform Audit & Governance Log</h1>
        <p class="ap-page-subtitle">
          Immutable chronological ledger of administrative actions, sign-ins, and access-denied events.
        </p>
      </div>
      <app-status-badge state="Pending" customLabel="ADM-SCR-008" [showDot]="false" />
    </header>

    <section class="ap-card">
      <app-empty-state
        icon="file"
        title="Forensic Audit Ledger Ready"
        description="Scaffolded for GET /v1/admin/audit-logs and GET /v1/admin/audit-logs/{auditEventId}."
      />
    </section>
  `,
})
export class AdminAuditComponent {}
