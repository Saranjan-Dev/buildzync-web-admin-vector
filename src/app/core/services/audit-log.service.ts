import { Observable } from 'rxjs';
import {
  AuditEvent,
  AuditEventDetail,
  AuditLogQuery,
  AuditLogTab,
  CommandReceipt,
  ListEnvelope,
} from '../../data/models';

/**
 * Abstract Immutable Forensic Audit Trail contract.
 * Implemented by StubAuditLogService (development) or HttpAuditLogService (.NET API).
 */
export abstract class AuditLogService {
  abstract getAuditLogs(query?: AuditLogQuery): Observable<ListEnvelope<AuditEvent>>;
  abstract getAuditEventDetail(auditEventId: string): Observable<AuditEventDetail>;
  abstract logExportEvent(tab: AuditLogTab, rowCount: number): Observable<CommandReceipt>;
}
