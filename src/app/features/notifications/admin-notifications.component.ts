import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EmptyStateComponent, StatusBadgeComponent } from '../../shared/components';

/**
 * ADM-SCR-007: Platform Notifications & Announcements (/admin/notifications).
 */
@Component({
  selector: 'app-admin-notifications',
  standalone: true,
  imports: [EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="ap-page-header">
      <div>
        <div class="ap-breadcrumb">
          <span>Platform Admin</span>
          <span>/</span>
          <span>Notifications</span>
        </div>
        <h1 class="ap-page-title">Platform Communications</h1>
        <p class="ap-page-subtitle">
          Manage administrative inbox alerts, targeted broadcast announcements, and outbox delivery health.
        </p>
      </div>
      <app-status-badge state="Pending" customLabel="ADM-SCR-007" [showDot]="false" />
    </header>

    <section class="ap-card">
      <app-empty-state
        icon="bell"
        title="Notifications & Broadcasts Module Ready"
        description="Scaffolded for /v1/admin/announcements publish and delivery tracking views."
      />
    </section>
  `,
})
export class AdminNotificationsComponent {}
