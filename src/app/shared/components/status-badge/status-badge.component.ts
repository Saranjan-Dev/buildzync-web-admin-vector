import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type BadgeTone = 'green' | 'amber' | 'red' | 'purple' | 'blue' | 'slate';

const GREEN_STATES = new Set([
  'Verified',
  'Active',
  'Approved',
  'Published',
  'Completed',
  'HandedOver',
  'Sent',
  'Success',
  'Compliant',
  'Resolved',
  'Healthy',
  'Production',
  'Enforced',
  'Enabled',
]);

const AMBER_STATES = new Set([
  'Pending',
  'Pending Review',
  'PendingReview',
  'Needs Information',
  'NeedsInformation',
  'VerificationPending',
  'UnderAuditReview',
  'AgreementPending',
  'OnHold',
  'Queued',
  'Scheduled',
  'Tendering',
  'TenderReady',
  'DirectRequest',
  'UnderReview',
  'EvidenceRequested',
  'Degraded',
  'Reindexing',
  'Beta',
  'High',
  'Medium',
]);

const RED_STATES = new Set([
  'Suspended',
  'Rejected',
  'Revoked',
  'Expired',
  'Failed',
  'Denied',
  'Cancelled',
  'Restricted',
  'Inactive',
  'Escalated',
  'Critical',
  'Offline',
  'Disabled',
  'KillSwitchActive',
]);

const PURPLE_STATES = new Set(['Appealed', 'PlatformAdmin', 'ConditionalGated', 'Variation']);

const BLUE_STATES = new Set([
  'ProjectOwner',
  'ContractorPM',
  'SiteEngineer',
  'SiteSupervisor',
  'Claim',
  'Handover',
  'Owner',
  'Contractor',
  'Supervisor',
  'CrossApp',
]);

@Component({
  selector: 'app-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './status-badge.component.scss',
  template: `
    <span [class]="badgeClass()">
      @if (showDot()) {
        <span class="ap-badge__dot" aria-hidden="true"></span>
      }
      <span>{{ displayLabel() }}</span>
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly state = input.required<string>();
  readonly customLabel = input<string | null>(null);
  readonly showDot = input<boolean>(true);
  readonly toneOverride = input<BadgeTone | null>(null);

  protected readonly tone = computed<BadgeTone>(() => {
    const override = this.toneOverride();
    if (override) {
      return override;
    }

    const raw = this.state();
    if (GREEN_STATES.has(raw)) {
      return 'green';
    }
    if (AMBER_STATES.has(raw)) {
      return 'amber';
    }
    if (RED_STATES.has(raw)) {
      return 'red';
    }
    if (PURPLE_STATES.has(raw)) {
      return 'purple';
    }
    if (BLUE_STATES.has(raw)) {
      return 'blue';
    }
    return 'slate';
  });

  protected readonly badgeClass = computed<string>(() => `ap-badge ap-badge--${this.tone()}`);

  protected readonly displayLabel = computed<string>(() => {
    const custom = this.customLabel();
    if (custom) {
      return custom;
    }
    const raw = this.state().trim();
    if (!raw || raw.includes(' ')) {
      return raw;
    }
    return raw.replace(/([a-z])([A-Z])/g, '$1 $2');
  });
}
