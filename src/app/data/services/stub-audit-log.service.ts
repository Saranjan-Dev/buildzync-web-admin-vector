import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { AuditLogService } from '../../core/services/audit-log.service';
import {
  ApiErrorEnvelope,
  AuditEventDetail,
  AuditLogQuery,
  AuditLogTab,
  CommandReceipt,
  ListEnvelope,
  AuditEvent,
} from '../models';

const INITIAL_AUDIT_EVENTS: AuditEventDetail[] = [
  {
    id: 'aud-501',
    actorUserId: 'adm-001',
    actorName: 'Nadeesha Perera',
    actorRole: 'PlatformAdmin',
    actionType: 'USER_ACCOUNT_SUSPENDED',
    targetEntity: 'UserAccount',
    targetRecordId: 'usr-pm-203',
    outcome: 'Success',
    details: 'Suspended Suresh Karunaratne under POL-VER-04; invalidated active sessions.',
    correlationId: 'corr-9a82f1-0041',
    timestamp: '2026-12-05T04:42:00Z',
    originatingIpMasked: '112.134.xx.xx',
    beforeAttributes: { accountState: 'Active', tokenVersion: 4 },
    afterAttributes: { accountState: 'Suspended', tokenVersion: 5, policyRef: 'POL-VER-04' },
  },
  {
    id: 'aud-502',
    actorUserId: 'adm-001',
    actorName: 'Nadeesha Perera',
    actorRole: 'PlatformAdmin',
    actionType: 'VERIFICATION_DECISION_APPROVED',
    targetEntity: 'VerificationSubmission',
    targetRecordId: 'ver-1002',
    outcome: 'Success',
    details: 'Approved CIDA C2 & BRN PV-00194420 for Kandy Heritage Constructions (Pvt) Ltd.',
    correlationId: 'corr-7c19e0-0108',
    timestamp: '2026-12-04T17:15:00Z',
    originatingIpMasked: '112.134.xx.xx',
    beforeAttributes: { verificationState: 'Pending Review', checklistDone: 3 },
    afterAttributes: { verificationState: 'Verified', checklistDone: 4, cidaGrade: 'C2' },
  },
  {
    id: 'aud-503',
    actorUserId: 'adm-001',
    actorName: 'Nadeesha Perera',
    actorRole: 'PlatformAdmin',
    actionType: 'AI_FEATURE_GATE_INSPECTED',
    targetEntity: 'AiFeatureConfig',
    targetRecordId: 'AI-12',
    outcome: 'Success',
    details: 'Confirmed AI-12 Silent Scope-Creep Candidate Detector remains ConditionalGated (disabled).',
    correlationId: 'corr-6d10b4-0082',
    timestamp: '2026-12-04T11:30:00Z',
    originatingIpMasked: '112.134.xx.xx',
    beforeAttributes: { enabled: false, releaseGate: 'ConditionalGated' },
    afterAttributes: { enabled: false, releaseGate: 'ConditionalGated' },
  },
  {
    id: 'aud-504',
    actorUserId: 'adm-001',
    actorName: 'Nadeesha Perera',
    actorRole: 'PlatformAdmin',
    actionType: 'ADMIN_MFA_VERIFIED',
    targetEntity: 'AdminSession',
    targetRecordId: 'sess-adm-8841',
    outcome: 'Success',
    details: 'Mandatory 6-digit TOTP MFA verification succeeded; privileged JWT issued.',
    correlationId: 'corr-1f09a2-0001',
    timestamp: '2026-12-05T05:30:00Z',
    originatingIpMasked: '112.134.xx.xx',
    beforeAttributes: { mfaVerified: false },
    afterAttributes: { mfaVerified: true, tokenVersion: 1 },
  },
  {
    id: 'aud-505',
    actorUserId: 'adm-002',
    actorName: 'Kasun Silva',
    actorRole: 'PlatformAdmin',
    actionType: 'ADMIN_SIGNIN_FAILED',
    targetEntity: 'AdminSession',
    targetRecordId: 'adm-002',
    outcome: 'Failed',
    details: 'Invalid 6-digit authenticator code entered on attempt #2.',
    correlationId: 'corr-3e41c8-0092',
    timestamp: '2026-12-04T08:19:00Z',
    originatingIpMasked: '203.94.xx.xx',
    beforeAttributes: { failedLoginAttempts: 1 },
    afterAttributes: { failedLoginAttempts: 2 },
  },
  {
    id: 'aud-506',
    actorUserId: 'usr-pm-203',
    actorName: 'Suresh Karunaratne',
    actorRole: 'ContractorPM',
    actionType: 'PORTAL_SIGNIN_BLOCKED_SUSPENDED',
    targetEntity: 'UserAccount',
    targetRecordId: 'usr-pm-203',
    outcome: 'Denied',
    details: 'Blocked portal login attempt for suspended user account; redirected to /restricted/suspended.',
    correlationId: 'corr-8b20f4-0117',
    timestamp: '2026-12-03T19:44:00Z',
    originatingIpMasked: '175.157.xx.xx',
    beforeAttributes: { accountState: 'Suspended' },
    afterAttributes: { sessionGranted: false },
  },
  {
    id: 'aud-507',
    actorUserId: 'adm-001',
    actorName: 'Nadeesha Perera',
    actorRole: 'PlatformAdmin',
    actionType: 'PRIVACY_BOUNDARY_CHAT_DENIED',
    targetEntity: 'ProjectChatThread',
    targetRecordId: 'prj-1002',
    outcome: 'Denied',
    details: 'Blocked direct API read attempt on private project chat thread (Admin privacy boundary).',
    correlationId: 'corr-4c77d1-0205',
    timestamp: '2026-12-04T15:02:00Z',
    originatingIpMasked: '112.134.xx.xx',
    beforeAttributes: { actorRole: 'PlatformAdmin', resourceScope: 'ProjectPrivateChat' },
    afterAttributes: { httpStatus: 403, policyCode: 'TENANT_PRIVACY_LOCK' },
  },
  {
    id: 'aud-508',
    actorUserId: 'adm-002',
    actorName: 'Kasun Silva',
    actorRole: 'PlatformAdmin',
    actionType: 'PRIVACY_BOUNDARY_AI_VAULT_DENIED',
    targetEntity: 'CompanyAiVault',
    targetRecordId: 'org-101',
    outcome: 'Denied',
    details: 'Enforced zero-access isolation on contractor private AI Knowledge Vault document chunks.',
    correlationId: 'corr-5a18e9-0231',
    timestamp: '2026-12-03T13:11:00Z',
    originatingIpMasked: '203.94.xx.xx',
    beforeAttributes: { actorRole: 'PlatformAdmin', resourceScope: 'CompanyAiVaultChunks' },
    afterAttributes: { httpStatus: 403, policyCode: 'AI_VAULT_TENANT_ISOLATION' },
  },
];

const SIGNIN_ACTIONS = new Set([
  'ADMIN_MFA_VERIFIED',
  'ADMIN_SIGNIN_FAILED',
  'PORTAL_SIGNIN_BLOCKED_SUSPENDED',
  'ADMIN_SESSIONS_REVOKED',
]);

const ACCESS_DENIED_ACTIONS = new Set([
  'PRIVACY_BOUNDARY_CHAT_DENIED',
  'PRIVACY_BOUNDARY_AI_VAULT_DENIED',
]);

/**
 * Temporary swappable stub implementation of AuditLogService.
 */
@Injectable()
export class StubAuditLogService extends AuditLogService {
  private readonly authService = inject(AdminAuthService);
  private events: AuditEventDetail[] = structuredClone(INITIAL_AUDIT_EVENTS);

  override getAuditLogs(query?: AuditLogQuery): Observable<ListEnvelope<AuditEvent>> {
    const tab = query?.tab ?? 'activity';
    const search = query?.search?.trim().toLowerCase() ?? '';
    const actorRole = query?.actorRole ?? 'ALL';
    const outcome = query?.outcome ?? 'ALL';
    const fromMs = query?.fromDate ? Date.parse(query.fromDate) : null;
    const toMs = query?.toDate ? Date.parse(`${query.toDate}T23:59:59Z`) : null;
    const page = Math.max(1, query?.page ?? 1);
    const pageSize = Math.max(1, query?.pageSize ?? 20);

    const filtered = this.events.filter((ev) => {
      if (tab === 'signin' && !SIGNIN_ACTIONS.has(ev.actionType)) {
        return false;
      }
      if (tab === 'access' && ev.outcome !== 'Denied' && !ACCESS_DENIED_ACTIONS.has(ev.actionType)) {
        return false;
      }
      if (actorRole !== 'ALL' && ev.actorRole !== actorRole) {
        return false;
      }
      if (outcome !== 'ALL' && ev.outcome !== outcome) {
        return false;
      }
      const evMs = Date.parse(ev.timestamp);
      if (fromMs !== null && !Number.isNaN(fromMs) && evMs < fromMs) {
        return false;
      }
      if (toMs !== null && !Number.isNaN(toMs) && evMs > toMs) {
        return false;
      }
      if (!search) {
        return true;
      }
      return (
        ev.actorName.toLowerCase().includes(search) ||
        ev.actionType.toLowerCase().includes(search) ||
        ev.targetEntity.toLowerCase().includes(search) ||
        ev.targetRecordId.toLowerCase().includes(search) ||
        ev.correlationId.toLowerCase().includes(search) ||
        ev.details.toLowerCase().includes(search)
      );
    });

    const start = (page - 1) * pageSize;
    const items: AuditEvent[] = filtered.slice(start, start + pageSize).map((ev) => ({
      id: ev.id,
      actorUserId: ev.actorUserId,
      actorName: ev.actorName,
      actorRole: ev.actorRole,
      actionType: ev.actionType,
      targetEntity: ev.targetEntity,
      targetRecordId: ev.targetRecordId,
      outcome: ev.outcome,
      details: ev.details,
      correlationId: ev.correlationId,
      timestamp: ev.timestamp,
    }));

    return of({
      items,
      totalCount: filtered.length,
      page,
      pageSize,
    }).pipe(delay(150));
  }

  override getAuditEventDetail(auditEventId: string): Observable<AuditEventDetail> {
    const found = this.events.find((ev) => ev.id === auditEventId);
    if (!found) {
      const error: ApiErrorEnvelope = {
        status: 404,
        code: 'AUDIT_EVENT_NOT_FOUND',
        message: `Audit event ${auditEventId} was not found.`,
      };
      return throwError(() => error);
    }
    return of(structuredClone(found)).pipe(delay(110));
  }

  override logExportEvent(tab: AuditLogTab, rowCount: number): Observable<CommandReceipt> {
    const admin = this.authService.currentAdmin();
    const now = new Date().toISOString();
    const id = `aud-${Date.now()}`;
    const event: AuditEventDetail = {
      id,
      actorUserId: admin?.id ?? 'adm-001',
      actorName: admin?.fullName ?? 'Platform Admin',
      actorRole: 'PlatformAdmin',
      actionType: 'AUDIT_LOG_CSV_EXPORTED',
      targetEntity: 'AuditLedger',
      targetRecordId: tab,
      outcome: 'Success',
      details: `Exported ${rowCount} redacted audit record(s) from ${tab} ledger tab.`,
      correlationId: `corr-exp-${Date.now().toString(36)}`,
      timestamp: now,
      originatingIpMasked: '112.134.xx.xx',
      beforeAttributes: null,
      afterAttributes: { tab, exportedRows: rowCount, formulaSanitized: true },
    };

    this.events = [event, ...this.events];
    return of({
      id,
      status: 'Logged',
      timestamp: now,
      message: 'Audit export recorded in immutable ledger.',
    }).pipe(delay(80));
  }
}
