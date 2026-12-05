import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { DisputeService } from '../../../core/services/dispute.service';
import {
  ApiErrorEnvelope,
  DisputeCaseSummary,
  DisputeCategory,
  DisputeSeverity,
  DisputeStatus,
} from '../../../data/models';
import {
  BzIconComponent,
  DataTableComponent,
  StatusBadgeComponent,
} from '../../../shared/components';

/**
 * Escalated Claims, Variations & Handover Disputes Queue (/admin/disputes).
 */
@Component({
  selector: 'app-dispute-queue',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    DatePipe,
    DecimalPipe,
    BzIconComponent,
    StatusBadgeComponent,
    DataTableComponent,
  ],
  templateUrl: './dispute-queue.component.html',
  styleUrl: './dispute-queue.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DisputeQueueComponent {
  private readonly disputeService = inject(DisputeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly disputes = signal<DisputeCaseSummary[]>([]);
  protected readonly totalCount = signal<number>(0);

  protected readonly searchQuery = signal<string>('');
  protected readonly categoryFilter = signal<DisputeCategory | 'ALL'>('ALL');
  protected readonly statusFilter = signal<DisputeStatus | 'ALL'>('ALL');
  protected readonly severityFilter = signal<DisputeSeverity | 'ALL'>('ALL');
  protected readonly page = signal<number>(1);
  protected readonly pageSize = 10;

  protected readonly escalatedCount = computed<number>(
    () => this.disputes().filter((d) => d.status === 'Escalated').length,
  );
  protected readonly activeReviewCount = computed<number>(
    () =>
      this.disputes().filter(
        (d) => d.status === 'UnderReview' || d.status === 'EvidenceRequested',
      ).length,
  );
  protected readonly resolvedCount = computed<number>(
    () =>
      this.disputes().filter(
        (d) => d.status === 'Resolved' || d.status === 'Dismissed' || d.status === 'Closed',
      ).length,
  );

  protected readonly hasActiveFilters = computed<boolean>(
    () =>
      Boolean(this.searchQuery()) ||
      this.categoryFilter() !== 'ALL' ||
      this.statusFilter() !== 'ALL' ||
      this.severityFilter() !== 'ALL',
  );

  constructor() {
    this.loadDisputes();
  }

  protected onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.page.set(1);
    this.loadDisputes();
  }

  protected onCategoryChange(value: DisputeCategory | 'ALL'): void {
    this.categoryFilter.set(value);
    this.page.set(1);
    this.loadDisputes();
  }

  protected onStatusChange(value: DisputeStatus | 'ALL'): void {
    this.statusFilter.set(value);
    this.page.set(1);
    this.loadDisputes();
  }

  protected onSeverityChange(value: DisputeSeverity | 'ALL'): void {
    this.severityFilter.set(value);
    this.page.set(1);
    this.loadDisputes();
  }

  protected onPageChange(nextPage: number): void {
    this.page.set(nextPage);
    this.loadDisputes();
  }

  protected clearFilters(): void {
    this.searchQuery.set('');
    this.categoryFilter.set('ALL');
    this.statusFilter.set('ALL');
    this.severityFilter.set('ALL');
    this.page.set(1);
    this.loadDisputes();
  }

  protected loadDisputes(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.disputeService
      .getDisputes({
        search: this.searchQuery(),
        category: this.categoryFilter(),
        status: this.statusFilter(),
        severity: this.severityFilter(),
        page: this.page(),
        pageSize: this.pageSize,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (envelope) => {
          this.disputes.set(envelope.items);
          this.totalCount.set(envelope.totalCount);
        },
        error: (err: unknown) => {
          const msg =
            typeof err === 'object' && err !== null && 'message' in err
              ? String((err as Partial<ApiErrorEnvelope>).message ?? '')
              : '';
          this.errorMessage.set(msg || 'Unable to load escalated disputes queue.');
        },
      });
  }
}
