import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { DisputeService } from '../../../core/services/dispute.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  ApiErrorEnvelope,
  DisputeCaseDetail,
  DisputeEvidenceItem,
  DisputeRulingDisposition,
} from '../../../data/models';
import {
  BzIconComponent,
  ConfirmModalComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../shared/components';

interface DispositionOption {
  value: DisputeRulingDisposition;
  label: string;
}

const DISPOSITION_OPTIONS: readonly DispositionOption[] = [
  { value: 'UpholdOwner', label: 'Uphold Project Owner Position' },
  { value: 'UpholdContractor', label: 'Uphold Contractor Position' },
  { value: 'PartialAdjustment', label: 'Record Partial Adjustment Directive' },
  { value: 'ReturnForRectification', label: 'Return Package for Rectification' },
  { value: 'DismissEscalation', label: 'Dismiss Escalation (Out of Policy Scope)' },
];

/**
 * Escalated Dispute Evidence Inspection & Administrative Ruling (/admin/disputes/:disputeId).
 */
@Component({
  selector: 'app-dispute-detail',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    DatePipe,
    DecimalPipe,
    BzIconComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    ConfirmModalComponent,
  ],
  templateUrl: './dispute-detail.component.html',
  styleUrl: './dispute-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DisputeDetailComponent {
  private readonly disputeService = inject(DisputeService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly disputeId = input.required<string>();

  protected readonly dispositionOptions = DISPOSITION_OPTIONS;
  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly caseDetail = signal<DisputeCaseDetail | null>(null);
  protected readonly previewEvidence = signal<DisputeEvidenceItem | null>(null);

  protected readonly statusActionMode = signal<'UnderReview' | 'EvidenceRequested' | 'Closed' | null>(
    null,
  );
  protected readonly statusNote = signal<string>('');
  protected readonly statusSubmitting = signal<boolean>(false);

  protected readonly rulingDisposition = signal<DisputeRulingDisposition>('PartialAdjustment');
  protected readonly rulingPolicyRef = signal<string>('POL-DISP-01');
  protected readonly rulingDirective = signal<string>('');
  protected readonly rulingRationale = signal<string>('');
  protected readonly rulingModalOpen = signal<boolean>(false);
  protected readonly rulingSubmitting = signal<boolean>(false);

  protected readonly canIssueRuling = computed<boolean>(() => {
    const current = this.caseDetail();
    return Boolean(
      current &&
        current.ruling === null &&
        (current.status === 'Escalated' ||
          current.status === 'UnderReview' ||
          current.status === 'EvidenceRequested'),
    );
  });

  protected readonly canCloseCase = computed<boolean>(() => {
    const current = this.caseDetail();
    return Boolean(current && (current.status === 'Resolved' || current.status === 'Dismissed'));
  });

  protected readonly rulingFormInvalid = computed<boolean>(
    () =>
      !this.rulingPolicyRef().trim() ||
      this.rulingDirective().trim().length < 10 ||
      this.rulingRationale().trim().length < 15,
  );

  ngOnInit(): void {
    this.loadDispute();
  }

  protected loadDispute(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.disputeService
      .getDisputeById(this.disputeId())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (detail) => this.caseDetail.set(detail),
        error: (err: unknown) => {
          this.errorMessage.set(this.extractError(err));
        },
      });
  }

  protected toggleEvidencePreview(item: DisputeEvidenceItem): void {
    const current = this.previewEvidence();
    this.previewEvidence.set(current?.id === item.id ? null : item);
  }

  protected openStatusModal(nextStatus: 'UnderReview' | 'EvidenceRequested' | 'Closed'): void {
    this.statusActionMode.set(nextStatus);
    this.statusNote.set('');
  }

  protected closeStatusModal(): void {
    if (!this.statusSubmitting()) {
      this.statusActionMode.set(null);
    }
  }

  protected confirmStatusUpdate(): void {
    const current = this.caseDetail();
    const nextStatus = this.statusActionMode();
    if (!current || !nextStatus || this.statusNote().trim().length < 8) {
      return;
    }

    this.statusSubmitting.set(true);
    this.disputeService
      .updateStatus(current.id, {
        nextStatus,
        note: this.statusNote().trim(),
        expectedVersion: current.version,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.statusSubmitting.set(false)),
      )
      .subscribe({
        next: (updated) => {
          this.caseDetail.set(updated);
          this.statusActionMode.set(null);
          this.toast.success('Case Updated', `Dispute ${updated.caseRef} is now ${updated.status}.`);
        },
        error: (err: unknown) => {
          this.toast.error('Status Update Failed', this.extractError(err));
        },
      });
  }

  protected openRulingModal(): void {
    if (!this.rulingFormInvalid()) {
      this.rulingModalOpen.set(true);
    }
  }

  protected closeRulingModal(): void {
    if (!this.rulingSubmitting()) {
      this.rulingModalOpen.set(false);
    }
  }

  protected confirmRuling(): void {
    const current = this.caseDetail();
    if (!current || this.rulingFormInvalid()) {
      return;
    }

    this.rulingSubmitting.set(true);
    this.disputeService
      .submitRuling(current.id, {
        disposition: this.rulingDisposition(),
        policyRef: this.rulingPolicyRef().trim(),
        directiveSummary: this.rulingDirective().trim(),
        rationale: this.rulingRationale().trim(),
        expectedVersion: current.version,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.rulingSubmitting.set(false)),
      )
      .subscribe({
        next: (updated) => {
          this.caseDetail.set(updated);
          this.rulingModalOpen.set(false);
          this.toast.success(
            'Governance Ruling Recorded',
            `Case ${updated.caseRef} transitioned to ${updated.status} (v${updated.version}).`,
          );
        },
        error: (err: unknown) => {
          this.toast.error('Ruling Failed', this.extractError(err));
        },
      });
  }

  private extractError(err: unknown): string {
    if (typeof err === 'object' && err !== null && 'message' in err) {
      const msg = String((err as Partial<ApiErrorEnvelope>).message ?? '');
      if (msg) {
        return msg;
      }
    }
    return 'Unable to load or update dispute docket.';
  }
}
