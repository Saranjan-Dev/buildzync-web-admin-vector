import { Injectable, inject } from '@angular/core';
import { Observable, map, of } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { AuditLogService } from '../../core/services/audit-log.service';
import {
  BackendAuditLogItemResponse,
  BackendListEnvelope,
  clampPageSize,
  mapAuditLogDetail,
  mapAuditLogItem,
} from '../mappers/backend-dto.mappers';
import {
  AuditEvent,
  AuditEventDetail,
  AuditLogQuery,
  AuditLogTab,
  CommandReceipt,
  ListEnvelope,
} from '../models';

function toUtcRangeBoundary(dateStr: string | undefined, endOfDay: boolean): string | undefined {
  if (!dateStr || !dateStr.trim()) {
    return undefined;
  }
  const trimmed = dateStr.trim();
  if (trimmed.includes('T')) {
    return trimmed;
  }
  return endOfDay ? `${trimmed}T23:59:59Z` : `${trimmed}T00:00:00Z`;
}

/**
 * Live HTTP implementation of AuditLogService wired to .NET 10 Admin endpoints:
 * - GET /api/v1/admin/audit-logs
 * - GET /api/v1/admin/audit-logs/{auditEventId}
 */
@Injectable()
export class HttpAuditLogService extends AuditLogService {
  private readonly api = inject(ApiService);

  override getAuditLogs(query?: AuditLogQuery): Observable<ListEnvelope<AuditEvent>> {
    const outcomeParam =
      query?.outcome && query.outcome !== 'ALL'
        ? query.outcome
        : query?.tab === 'access'
          ? 'Denied'
          : undefined;

    return this.api
      .get<BackendListEnvelope<BackendAuditLogItemResponse>>(ADMIN_API_ENDPOINTS.auditLogs.list, {
        params: {
          search: query?.search,
          outcome: outcomeParam,
          fromUtc: toUtcRangeBoundary(query?.fromDate, false),
          toUtc: toUtcRangeBoundary(query?.toDate, true),
          page: query?.page ?? 1,
          pageSize: clampPageSize(query?.pageSize, 50),
        },
      })
      .pipe(
        map((envelope) => {
          let items = envelope.items.map(mapAuditLogItem);
          if (query?.actorRole && query.actorRole !== 'ALL') {
            items = items.filter((item) => item.actorRole === query.actorRole);
          }
          return {
            items,
            totalCount: envelope.totalCount,
            page: envelope.page,
            pageSize: envelope.pageSize,
          };
        }),
      );
  }

  override getAuditEventDetail(auditEventId: string): Observable<AuditEventDetail> {
    return this.api
      .get<BackendAuditLogItemResponse>(ADMIN_API_ENDPOINTS.auditLogs.detail(auditEventId))
      .pipe(map(mapAuditLogDetail));
  }

  override logExportEvent(tab: AuditLogTab, rowCount: number): Observable<CommandReceipt> {
    return of({
      id: `export-${tab}-${Date.now()}`,
      status: 'Exported',
      timestamp: new Date().toISOString(),
      message: `Exported ${rowCount} audit event(s) from ${tab} view.`,
    });
  }
}
