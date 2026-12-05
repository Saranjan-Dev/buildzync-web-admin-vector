import { AuditOutcome } from './admin-enums.model';

export type AuditLogTab = 'activity' | 'signin' | 'access';

/**
 * Immutable forensic audit ledger entry (GET /v1/admin/audit-logs).
 */
export interface AuditEvent {
  id: string;
  actorUserId: string;
  actorName: string;
  actorRole: string;
  actionType: string;
  targetEntity: string;
  targetRecordId: string;
  outcome: AuditOutcome;
  details: string;
  correlationId: string;
  timestamp: string;
}

/**
 * GET /v1/admin/audit-logs/{auditEventId} — detail inspection with redacted snapshots.
 */
export interface AuditEventDetail extends AuditEvent {
  originatingIpMasked: string | null;
  beforeAttributes: Record<string, string | number | boolean | null> | null;
  afterAttributes: Record<string, string | number | boolean | null> | null;
}

export interface AuditLogQuery {
  tab?: AuditLogTab;
  search?: string;
  actorRole?: string | 'ALL';
  outcome?: AuditOutcome | 'ALL';
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}
