import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  BzIconComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../shared/components';

/**
 * ADM-SCR-005: Projects & Construction Oversight (/admin/projects).
 * Enforces metadata-only projection boundaries (GAP-ADM-13).
 */
@Component({
  selector: 'app-admin-projects',
  standalone: true,
  imports: [BzIconComponent, EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .adm-stack {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }
  `,
  template: `
    <header class="ap-page-header">
      <div>
        <div class="ap-breadcrumb">
          <span>Platform Admin</span>
          <span>/</span>
          <span>Projects</span>
        </div>
        <h1 class="ap-page-title">Projects & Construction Oversight</h1>
        <p class="ap-page-subtitle">
          Metadata-only platform registry enforcing privacy boundaries on operational and commercial records.
        </p>
      </div>
      <app-status-badge state="Pending" customLabel="ADM-SCR-005" [showDot]="false" />
    </header>

    <div class="adm-stack">
      <div class="ap-privacy-banner">
        <app-bz-icon name="lock" [size]="18" />
        <div>
          <strong>Privacy-Limited Projection:</strong> Platform Admin views identifier, district,
          lifecycle status, permitted organisation references, and compliance state only. Private
          contract sums, BOQ rates, bank proofs, chats, and unpublished site records are excluded.
        </div>
      </div>

      <section class="ap-card">
        <app-empty-state
          icon="briefcase"
          title="Metadata-Only Project Registry Ready"
          description="Scaffolded for GET /v1/admin/projects and GET /v1/admin/projects/{projectId} using AdminProjectMetadata."
        />
      </section>
    </div>
  `,
})
export class AdminProjectsComponent {}
