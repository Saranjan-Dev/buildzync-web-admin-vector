import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EmptyStateComponent, StatusBadgeComponent } from '../../shared/components';

/**
 * ADM-SCR-003: Platform Command Dashboard (/admin/dashboard).
 */
@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="ap-page-header">
      <div>
        <div class="ap-breadcrumb">
          <span>Platform Admin</span>
          <span>/</span>
          <span>Dashboard</span>
        </div>
        <h1 class="ap-page-title">Platform Command Dashboard</h1>
        <p class="ap-page-subtitle">
          Approved platform aggregates, registration trends, and contractor verification backlog.
        </p>
      </div>
      <app-status-badge state="Pending" customLabel="ADM-SCR-003" [showDot]="false" />
    </header>

    <section class="ap-card">
      <app-empty-state
        icon="dashboard"
        title="Dashboard Analytics Module Ready"
        description="Scaffolded for GET /v1/admin/dashboard (KPI horizon, 30d/90d/all timeframe selector, registration trend chart, and user distribution)."
      />
    </section>
  `,
})
export class AdminDashboardComponent {}
