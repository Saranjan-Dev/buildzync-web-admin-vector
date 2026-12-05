import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EmptyStateComponent, StatusBadgeComponent } from '../../shared/components';

/**
 * ADM-SCR-004: Users & Organizations Directory (/admin/users).
 */
@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="ap-page-header">
      <div>
        <div class="ap-breadcrumb">
          <span>Platform Admin</span>
          <span>/</span>
          <span>Users & Organisations</span>
        </div>
        <h1 class="ap-page-title">Users & Organizations Directory</h1>
        <p class="ap-page-subtitle">
          Review registered accounts, enforce documented restrictions/reactivations, and audit legal organisations.
        </p>
      </div>
      <app-status-badge state="Pending" customLabel="ADM-SCR-004" [showDot]="false" />
    </header>

    <section class="ap-card">
      <app-empty-state
        icon="users"
        title="Users & Organisations Directory Ready"
        description="Scaffolded for GET /v1/admin/users, GET /v1/admin/organisations, and /restrict or /reactivate governance commands."
      />
    </section>
  `,
})
export class AdminUsersComponent {}
