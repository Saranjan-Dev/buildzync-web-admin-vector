import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AdminAuthService } from '../../../core/auth/admin-auth.service';
import { ContractorVerificationService } from '../../../core/services/contractor-verification.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  ApiErrorEnvelope,
  BusinessVerificationState,
  VerificationChecklistItem,
  VerificationEvidenceFile,
  VerificationSubmission,
} from '../../../data/models';
import {
  BzIconComponent,
  ConfirmModalComponent,
  ConfirmModalVariant,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../shared/components';

type DetailTab = 'overview' | 'documents' | 'checklist' | 'history';
type GovernanceActionMode = 'approve' | 'needs_info' | 'reject' | 'revoke' | 'suspend';

interface ActionModalConfig {
  mode: GovernanceActionMode;
  title: string;
  message: string;
  confirmLabel: string;
  variant: ConfirmModalVariant;
}

const ACTION_CONFIGS: Record<GovernanceActionMode, ActionModalConfig> = {
  approve: {
    mode: 'approve',
    title: 'Approve Contractor Verification',
    message:
      'Approving unlocks public directory visibility and tendering eligibility for this contracting firm.',
    confirmLabel: 'Approve Verification',
    variant: 'primary',
  },
  needs_info: {
    mode: 'needs_info',
    title: 'Request Document Resubmission',
    message:
      'Existing submitted evidence is preserved. Specify the missing or unclear documents required from the Contractor PM.',
    confirmLabel: 'Request Resubmission',
    variant: 'warning',
  },
  reject: {
    mode: 'reject',
    title: 'Reject Verification Application',
    message:
      'Rejection blocks public contractor listing until the firm submits rectified evidence or a formal appeal.',
    confirmLabel: 'Reject Application',
    variant: 'danger',
  },
  revoke: {
    mode: 'revoke',
    title: 'Revoke Active Verification',
    message:
      'Revoking immediately removes verified contractor status and commercial directory visibility.',
    confirmLabel: 'Revoke Verification',
    variant: 'danger',
  },
  suspend: {
    mode: 'suspend',
    title: 'Suspend Contractor Account',
    message:
      'Suspending restricts user authentication and active sessions independently from BRN/CIDA verification status.',
    confirmLabel: 'Suspend Account',
    variant: 'danger',
  },
};

/**
 * ADM-SCR-006 (Detail View): Contractor Verification Case Review & Document Inspection (/admin/verifications/:submissionId).
 */
@Component({
  selector: 'app-verification-detail',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    BzIconComponent,
    StatusBadgeComponent,
    ConfirmModalComponent,
    EmptyStateComponent,
  ],
  templateUrl: './verification-detail.component.html',
  styleUrl: './verification-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VerificationDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly verificationService = inject(ContractorVerificationService);
  private readonly authService = inject(AdminAuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly submission = signal<VerificationSubmission | null>(null);
  protected readonly activeTab = signal<DetailTab>('overview');

  protected readonly checklistDraft = signal<VerificationChecklistItem[]>([]);
  protected readonly savingChecklist = signal<boolean>(false);

  protected readonly inspectedFile = signal<{
    version: number;
    file: VerificationEvidenceFile;
  } | null>(null);
  protected readonly viewerZoom = signal<number>(100);

  protected readonly activeModal = signal<ActionModalConfig | null>(null);
  protected readonly submittingAction = signal<boolean>(false);

  protected readonly actionForm = this.fb.nonNullable.group({
    verifiedScope: [''],
    expiresAt: [''],
    policyRef: ['SEC-2026-001'],
    reason: ['', [Validators.required, Validators.minLength(5)]],
  });

  protected readonly checkedCount = computed<number>(
    () => this.checklistDraft().filter((item) => item.checked).length,
  );

  protected readonly totalChecklistCount = computed<number>(() => this.checklistDraft().length);

  protected readonly allChecklistVerified = computed<boolean>(() => {
    const items = this.checklistDraft();
    return items.length > 0 && items.every((item) => item.checked);
  });

  protected readonly isModalFormValid = computed<boolean>(() => {
    const modal = this.activeModal();
    if (!modal) {
      return false;
    }
    const val = this.actionForm.getRawValue();
    if (val.reason.trim().length < 5) {
      return false;
    }
    if (modal.mode === 'approve') {
      return val.verifiedScope.trim().length > 0 && val.expiresAt.trim().length > 0;
    }
    if (modal.mode === 'suspend') {
      return val.policyRef.trim().length > 0;
    }
    return true;
  });

  private currentSubmissionId = '';

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('submissionId') ?? '';
      this.currentSubmissionId = id;
      this.loadSubmission(id);
    });
  }

  protected selectTab(tab: DetailTab): void {
    this.activeTab.set(tab);
  }

  protected reload(): void {
    if (this.currentSubmissionId) {
      this.loadSubmission(this.currentSubmissionId);
    }
  }

  protected toggleChecklistItem(code: string, checked: boolean): void {
    this.checklistDraft.update((items) =>
      items.map((item) => (item.code === code ? { ...item, checked } : item)),
    );
  }

  protected updateChecklistNotes(code: string, notes: string): void {
    this.checklistDraft.update((items) =>
      items.map((item) => (item.code === code ? { ...item, notes } : item)),
    );
  }

  protected saveChecklist(): void {
    const current = this.submission();
    if (!current) {
      return;
    }

    this.savingChecklist.set(true);
    this.verificationService
      .updateChecklist(current.id, this.checklistDraft())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.savingChecklist.set(false)),
      )
      .subscribe({
        next: (updated) => {
          this.applySubmissionUpdate(updated);
          this.toast.success('Checklist Saved', 'Compliance checklist state has been updated.');
        },
        error: (err: unknown) => {
          this.toast.error('Save Failed', this.extractErrorMessage(err, 'Could not save checklist.'));
        },
      });
  }

  protected openDocumentViewer(version: number, file: VerificationEvidenceFile): void {
    this.inspectedFile.set({ version, file });
    this.viewerZoom.set(100);
  }

  protected closeDocumentViewer(): void {
    this.inspectedFile.set(null);
  }

  protected adjustZoom(delta: number): void {
    this.viewerZoom.update((z) => Math.min(150, Math.max(75, z + delta)));
  }

  protected downloadEvidenceSummary(file: VerificationEvidenceFile): void {
    const content = [
      `BuildZync Evidence Document Extract`,
      `Document Type: ${file.docType}`,
      `File Name: ${file.fileName}`,
      `Document Number: ${file.documentNumber ?? 'N/A'}`,
      `Issued Date: ${file.issuedDate ?? 'N/A'}`,
      `Expiry Date: ${file.expiryDate ?? 'No Expiry'}`,
      `Uploaded By: ${file.uploadedBy ?? 'Contractor PM'}`,
      '',
      ...(file.summaryLines ?? []),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${file.assetId}-summary.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  protected openActionModal(mode: GovernanceActionMode): void {
    const current = this.submission();
    if (!current) {
      return;
    }

    if (mode === 'approve' && !this.allChecklistVerified()) {
      this.activeTab.set('checklist');
      this.toast.warning(
        'Checklist Incomplete',
        'Verify all 4 compliance items (BRN, CIDA, Tax, Identity) before approving.',
      );
      return;
    }

    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const defaultExpiry = nextYear.toISOString().slice(0, 10);

    this.actionForm.reset({
      verifiedScope:
        current.verifiedScope ?? `General Building & Civil Construction (CIDA ${current.cidaGrade})`,
      expiresAt: current.expiresAt ?? defaultExpiry,
      policyRef: 'SEC-2026-001',
      reason: '',
    });

    this.activeModal.set(ACTION_CONFIGS[mode]);
  }

  protected closeModal(): void {
    if (!this.submittingAction()) {
      this.activeModal.set(null);
    }
  }

  protected confirmModalAction(): void {
    const modal = this.activeModal();
    const current = this.submission();
    if (!modal || !current) {
      return;
    }

    this.actionForm.markAllAsTouched();
    if (!this.isModalFormValid()) {
      return;
    }

    const { verifiedScope, expiresAt, policyRef, reason } = this.actionForm.getRawValue();
    this.submittingAction.set(true);

    if (modal.mode === 'suspend') {
      this.verificationService
        .suspendContractor(current.id, {
          policyRef: policyRef.trim(),
          reason: reason.trim(),
          expectedVersion: current.version,
        })
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.submittingAction.set(false)),
        )
        .subscribe({
          next: (updated) => {
            this.applySubmissionUpdate(updated);
            this.activeModal.set(null);
            this.toast.warning(
              'Account Suspended',
              `${updated.companyName} account access has been suspended under ${policyRef.trim()}.`,
            );
          },
          error: (err: unknown) => {
            this.toast.error(
              'Suspension Blocked',
              this.extractErrorMessage(err, 'Unable to suspend contractor account.'),
            );
          },
        });
      return;
    }

    const decisionMap: Record<
      Exclude<GovernanceActionMode, 'suspend'>,
      Extract<BusinessVerificationState, 'Verified' | 'Needs Information' | 'Rejected' | 'Revoked'>
    > = {
      approve: 'Verified',
      needs_info: 'Needs Information',
      reject: 'Rejected',
      revoke: 'Revoked',
    };

    const decision = decisionMap[modal.mode];

    this.verificationService
      .submitDecision(current.id, {
        decision,
        verifiedScope: modal.mode === 'approve' ? verifiedScope.trim() : undefined,
        expiresAt: modal.mode === 'approve' ? expiresAt : null,
        reason: reason.trim(),
        checklist: this.checklistDraft(),
        expectedVersion: current.version,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submittingAction.set(false)),
      )
      .subscribe({
        next: (updated) => {
          this.applySubmissionUpdate(updated);
          this.activeModal.set(null);
          this.refreshSidebarPendingCount();
          this.toast.success(
            'Verification Decision Recorded',
            `${updated.companyName} status updated to ${updated.verificationState}.`,
          );
        },
        error: (err: unknown) => {
          this.toast.error(
            'Decision Failed',
            this.extractErrorMessage(err, 'Unable to record verification decision.'),
          );
        },
      });
  }

  private loadSubmission(submissionId: string): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.verificationService
      .getSubmissionById(submissionId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (data) => {
          this.applySubmissionUpdate(data);
        },
        error: (err: unknown) => {
          this.submission.set(null);
          this.errorMessage.set(
            this.extractErrorMessage(err, 'Verification submission could not be loaded.'),
          );
        },
      });
  }

  private applySubmissionUpdate(data: VerificationSubmission): void {
    this.submission.set(data);
    this.checklistDraft.set(structuredClone(data.checklist));
    const latestVersion = data.evidenceHistory[0];
    if (latestVersion && latestVersion.files.length > 0 && !this.inspectedFile()) {
      this.inspectedFile.set({
        version: latestVersion.version,
        file: latestVersion.files[0],
      });
    }
  }

  private refreshSidebarPendingCount(): void {
    this.verificationService
      .getStatusCounts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (counts) => {
          this.authService.setPendingVerificationsCount(
            counts['Pending Review'] + counts['Appealed'],
          );
        },
      });
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (typeof err === 'object' && err !== null && 'message' in err) {
      const msg = (err as Partial<ApiErrorEnvelope>).message;
      if (typeof msg === 'string' && msg.trim().length > 0) {
        return msg;
      }
    }
    return fallback;
  }
}
