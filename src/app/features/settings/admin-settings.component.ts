import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EmptyStateComponent, StatusBadgeComponent } from '../../shared/components';

/**
 * ADM-SCR-009: Platform Configuration & Settings Hub (/admin/settings).
 */
@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="ap-page-header">
      <div>
        <div class="ap-breadcrumb">
          <span>Platform Admin</span>
          <span>/</span>
          <span>Settings</span>
        </div>
        <h1 class="ap-page-title">Platform Configuration & Settings Hub</h1>
        <p class="ap-page-subtitle">
          Manage notification templates, legal policies, service categories, and own session security.
        </p>
      </div>
      <app-status-badge state="Pending" customLabel="ADM-SCR-009" [showDot]="false" />
    </header>

    <section class="ap-card">
      <app-empty-state
        icon="settings"
        title="Settings & Governance Configuration Ready"
        description="Scaffolded for /v1/admin/notification-templates, /v1/admin/policies, /v1/admin/settings, and own session controls."
      />
    </section>
  `,
})
export class AdminSettingsComponent {}
