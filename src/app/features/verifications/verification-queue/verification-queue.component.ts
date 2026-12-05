import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { AdminAuthService } from '../../../core/auth/admin-auth.service';
import { ContractorVerificationService } from '../../../core/services/contractor-verification.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  ApiErrorEnvelope,
  BusinessVerificationState,
  UserAccountState,
  VerificationStatusCounts,
  VerificationSubmission,
} from '../../../data/models';
import {
  BzIconComponent,
  BzIconName,
  DataTableComponent,
  StatusBadgeComponent,
} from '../../../shared/components';

interface StatusTileConfig {
  state: BusinessVerificationState;
  label: string;
  icon: BzIconName;
  tone: 'amber' | 'blue' | 'green' | 'red' | 'purple';
}

const STATUS_TILES: readonly StatusTileConfig[] = [
  { state: 'Pending Review', label: 'Pending Review', icon: 'clock', tone: 'amber' },
  { state: 'Needs Information', label: 'Needs Info', icon: 'file', tone: 'blue' },
  { state: 'Verified', label: 'Verified', icon: 'check-circle', tone: 'green' },
  { state: 'Rejected', label: 'Rejected', icon: 'x-circle', tone: 'red' },
  { state: 'Expired', label: 'Expired', icon: 'clock', tone: 'purple' },
  { state: 'Revoked', label: 'Revoked', icon: 'alert-triangle', tone: 'red' },
  { state: 'Appealed', label: 'Appealed', icon: 'shield', tone: 'purple' },
];

const DEFAULT_COUNTS: VerificationStatusCounts = {
  Unverified: 0,
  'Pending Review': 0,
  'Needs Information': 0,
  Verified: 0,
  Rejected: 0,
  Expired: 0,
  Revoked: 0,
  Appealed: 0,
};

/**
 * ADM-SCR-006 (Queue View): Contractor BRN & CIDA Verification Queue (/admin/verifications).
 */
@Component({
  selector: 'app-verification-queue',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    DatePipe,
    BzIconComponent,
    StatusBadgeComponent,
    DataTableComponent,
  ],
  templateUrl: './verification-queue.component.html',
  styleUrl: './verification-queue.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VerificationQueueComponent {
  private readonly verificationService = inject(ContractorVerificationService);
  private readonly authService = inject(AdminAuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statusTiles = STATUS_TILES;
  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly submissions = signal<VerificationSubmission[]>([]);
  protected readonly statusCounts = signal<VerificationStatusCounts>(DEFAULT_COUNTS);
  protected readonly totalCount = signal<number>(0);

  protected readonly searchQuery = signal<string>('');
  protected readonly stateFilter = signal<BusinessVerificationState | 'ALL'>('ALL');
  protected readonly accountStateFilter = signal<UserAccountState | 'ALL'>('ALL');
  protected readonly cidaGradeFilter = signal<string>('ALL');
  protected readonly page = signal<number>(1);
  protected readonly pageSize = 12;

  protected readonly allSubmissionsCount = computed<number>(() => {
    const counts = this.statusCounts();
    return Object.values(counts).reduce((sum, val) => sum + val, 0);
  });

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const requestedState = params.get('state') as BusinessVerificationState | null;
      const validStates = new Set<string>(STATUS_TILES.map((t) => t.state));
      this.stateFilter.set(
        requestedState && validStates.has(requestedState) ? requestedState : 'ALL',
      );
      this.page.set(1);
      this.loadQueue();
    });
  }

  protected toggleStateFilter(state: BusinessVerificationState | 'ALL'): void {
    const next = state !== 'ALL' && this.stateFilter() === state ? 'ALL' : state;
    this.stateFilter.set(next);
    this.page.set(1);
    this.loadQueue();
  }

  protected onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.page.set(1);
    this.loadQueue();
  }

  protected onAccountFilterChange(value: UserAccountState | 'ALL'): void {
    this.accountStateFilter.set(value);
    this.page.set(1);
    this.loadQueue();
  }

  protected onCidaFilterChange(value: string): void {
    this.cidaGradeFilter.set(value);
    this.page.set(1);
    this.loadQueue();
  }

  protected onPageChange(nextPage: number): void {
    this.page.set(nextPage);
    this.loadQueue();
  }

  protected refresh(): void {
    this.loadQueue();
  }

  protected clearFilters(): void {
    this.searchQuery.set('');
    this.stateFilter.set('ALL');
    this.accountStateFilter.set('ALL');
    this.cidaGradeFilter.set('ALL');
    this.page.set(1);
    this.loadQueue();
  }

  protected exportQueueCsv(): void {
    const rows = this.submissions();
    if (rows.length === 0) {
      this.toast.info('Nothing to Export', 'No verification rows match the active filter.');
      return;
    }

    const header = [
      'Case ID',
      'Company Name',
      'Business Reg No',
      'CIDA Grade',
      'District',
      'Verification State',
      'Account State',
      'Evidence Version',
      'Submitted At',
    ];

    const escapeCell = (val: string | number): string =>
      `"${String(val).replace(/"/g, '""')}"`;

    const lines = [
      header.map(escapeCell).join(','),
      ...rows.map((item) =>
        [
          item.id,
          item.companyName,
          item.businessRegNo,
          item.cidaGrade,
          item.district,
          item.verificationState,
          item.accountStateSnapshot,
          `v${item.currentEvidenceVersion}`,
          item.submittedAt,
        ]
          .map(escapeCell)
          .join(','),
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'buildzync-verification-queue.csv';
    link.click();
    URL.revokeObjectURL(url);

    this.toast.success('Queue Exported', `Exported ${rows.length} verification record(s) to CSV.`);
  }

  protected companyInitials(companyName: string): string {
    const words = companyName.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      return 'CO';
    }
    if (words.length === 1) {
      return words[0].slice(0, 2).toUpperCase();
    }
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }

  private loadQueue(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      queue: this.verificationService.getQueue({
        search: this.searchQuery(),
        verificationState: this.stateFilter(),
        accountState: this.accountStateFilter(),
        cidaGrade: this.cidaGradeFilter(),
        page: this.page(),
        pageSize: this.pageSize,
      }),
      counts: this.verificationService.getStatusCounts(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: ({ queue, counts }) => {
          this.submissions.set(queue.items);
          this.totalCount.set(queue.totalCount);
          this.statusCounts.set(counts);
          this.authService.setPendingVerificationsCount(
            counts['Pending Review'] + counts['Appealed'],
          );
        },
        error: (err: unknown) => {
          const message =
            typeof err === 'object' && err !== null && 'message' in err
              ? String((err as Partial<ApiErrorEnvelope>).message ?? '')
              : '';
          this.errorMessage.set(message || 'Unable to load contractor verification queue.');
        },
      });
  }
}
