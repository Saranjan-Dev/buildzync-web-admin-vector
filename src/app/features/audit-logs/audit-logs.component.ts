import { DatePipe, JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuditLogService } from '../../core/services/audit-log.service';
import { ToastService } from '../../core/services/toast.service';
import { exportSanitizedCsv } from '../../core/utils/csv-export.util';
import {
  ApiErrorEnvelope,
  AuditEvent,
  AuditEventDetail,
  AuditLogTab,
  AuditOutcome,
} from '../../data/models';
import {
  BzIconComponent,
  DataTableComponent,
  StatusBadgeComponent,
} from '../../shared/components';

interface LedgerTabOption {
  value: AuditLogTab;
  label: string;
}

const LEDGER_TABS: readonly LedgerTabOption[] = [
  { value: 'activity', label: 'Administrative Activity' },
  { value: 'signin', label: 'Sign-In & MFA Events' },
  { value: 'access', label: 'Access Denied & Privacy Blocks' },
];

/**
 * ADM-SCR-008: Platform Audit & Governance Log (/admin/audit-logs).
 * Append-only forensic audit ledger with redacted attribute snapshots and audited CSV export.
 */
@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [FormsModule, DatePipe, JsonPipe, BzIconComponent, StatusBadgeComponent, DataTableComponent],
  templateUrl: './audit-logs.component.html',
  styleUrl: './audit-logs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditLogsComponent {
  private readonly auditService = inject(AuditLogService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly ledgerTabs = LEDGER_TABS;
  protected readonly activeTab = signal<AuditLogTab>('activity');

  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly events = signal<AuditEvent[]>([]);
  protected readonly totalCount = signal<number>(0);

  protected readonly searchQuery = signal<string>('');
  protected readonly actorRoleFilter = signal<string>('ALL');
  protected readonly outcomeFilter = signal<AuditOutcome | 'ALL'>('ALL');
  protected readonly fromDate = signal<string>('');
  protected readonly toDate = signal<string>('');
  protected readonly page = signal<number>(1);
  protected readonly pageSize = 12;

  protected readonly drawerOpen = signal<boolean>(false);
  protected readonly detailLoading = signal<boolean>(false);
  protected readonly selectedEvent = signal<AuditEventDetail | null>(null);

  protected readonly hasActiveFilters = computed<boolean>(
    () =>
      Boolean(this.searchQuery()) ||
      this.actorRoleFilter() !== 'ALL' ||
      this.outcomeFilter() !== 'ALL' ||
      Boolean(this.fromDate()) ||
      Boolean(this.toDate()),
  );

  constructor() {
    this.loadEvents();
  }

  protected selectTab(tab: AuditLogTab): void {
    this.activeTab.set(tab);
    this.page.set(1);
    this.loadEvents();
  }

  protected onFilterChange(): void {
    this.page.set(1);
    this.loadEvents();
  }

  protected onPageChange(nextPage: number): void {
    this.page.set(nextPage);
    this.loadEvents();
  }

  protected clearFilters(): void {
    this.searchQuery.set('');
    this.actorRoleFilter.set('ALL');
    this.outcomeFilter.set('ALL');
    this.fromDate.set('');
    this.toDate.set('');
    this.page.set(1);
    this.loadEvents();
  }

  protected inspectEvent(event: AuditEvent): void {
    this.drawerOpen.set(true);
    this.detailLoading.set(true);
    this.selectedEvent.set(null);

    this.auditService
      .getAuditEventDetail(event.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.detailLoading.set(false)),
      )
      .subscribe({
        next: (detail) => this.selectedEvent.set(detail),
        error: (err: unknown) => {
          this.drawerOpen.set(false);
          this.toast.error('Audit Load Failed', this.extractError(err));
        },
      });
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  protected exportAuditCsv(): void {
    const rows = this.events();
    if (rows.length === 0) {
      this.toast.info('Nothing to Export', 'No audit events match the active filters.');
      return;
    }

    exportSanitizedCsv(
      'buildzync-audit-log.csv',
      [
        'Event ID',
        'Timestamp',
        'Actor Name',
        'Actor Role',
        'Action Type',
        'Target Entity',
        'Target Record ID',
        'Outcome',
        'Correlation ID',
        'Details',
      ],
      rows.map((ev) => [
        ev.id,
        ev.timestamp,
        ev.actorName,
        ev.actorRole,
        ev.actionType,
        ev.targetEntity,
        ev.targetRecordId,
        ev.outcome,
        ev.correlationId,
        ev.details,
      ]),
    );

    this.auditService
      .logExportEvent(this.activeTab(), rows.length)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toast.success(
            'Audit Log Exported',
            `Downloaded ${rows.length} event(s) and recorded export action in ledger.`,
          );
          this.loadEvents();
        },
      });
  }

  protected loadEvents(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.auditService
      .getAuditLogs({
        tab: this.activeTab(),
        search: this.searchQuery(),
        actorRole: this.actorRoleFilter(),
        outcome: this.outcomeFilter(),
        fromDate: this.fromDate() || undefined,
        toDate: this.toDate() || undefined,
        page: this.page(),
        pageSize: this.pageSize,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (envelope) => {
          this.events.set(envelope.items);
          this.totalCount.set(envelope.totalCount);
        },
        error: (err: unknown) => {
          this.errorMessage.set(this.extractError(err));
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
    return 'Unable to retrieve immutable audit logs.';
  }
}
