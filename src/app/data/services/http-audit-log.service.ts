import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { AuditLogService } from '../../core/services/audit-log.service';
import {
  AuditEvent,
  AuditEventDetail,
  AuditLogQuery,
  AuditLogTab,
  CommandReceipt,
  ListEnvelope,
} from '../models';

/**
 * Production HTTP implementation of AuditLogService wired to .NET Admin endpoints.
 */
@Injectable()
export class HttpAuditLogService extends AuditLogService {
  private readonly api = inject(ApiService);

  override getAuditLogs(query?: AuditLogQuery): Observable<ListEnvelope<AuditEvent>> {
    return this.api.get<ListEnvelope<AuditEvent>>(ADMIN_API_ENDPOINTS.auditLogs.list, {
      params: {
        tab: query?.tab,
        search: query?.search,
        actorRole: query?.actorRole && query.actorRole !== 'ALL' ? query.actorRole : undefined,
        outcome: query?.outcome && query.outcome !== 'ALL' ? query.outcome : undefined,
        fromDate: query?.fromDate,
        toDate: query?.toDate,
        page: query?.page,
        pageSize: query?.pageSize,
      },
    });
  }

  override getAuditEventDetail(auditEventId: string): Observable<AuditEventDetail> {
    return this.api.get<AuditEventDetail>(ADMIN_API_ENDPOINTS.auditLogs.detail(auditEventId));
  }

  override logExportEvent(tab: AuditLogTab, rowCount: number): Observable<CommandReceipt> {
    return this.api.post<CommandReceipt, { tab: AuditLogTab; rowCount: number }>(
      `${ADMIN_API_ENDPOINTS.auditLogs.list}/export-audit`,
      { tab, rowCount },
    );
  }
}
