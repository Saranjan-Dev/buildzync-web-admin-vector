import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { SystemSettingsService } from '../../core/services/system-settings.service';
import {
  AdminActiveSession,
  AdminProfileUpdateRequest,
  ApiErrorEnvelope,
  NotificationTemplate,
  PlatformSettingItem,
  PolicyDocument,
  PrivacyIsolationRule,
  ServiceCategory,
  SystemSettingsBundle,
} from '../models';

const INITIAL_BUNDLE: SystemSettingsBundle = {
  platformSettings: [
    {
      settingKey: 'platform.service_fee_pct',
      label: 'Platform Facilitation Fee (%)',
      value: '1.50',
      description: 'Indicative commercial ledger facilitation rate referenced in dual agreements (record-only).',
      updatedAt: '2026-11-15T09:00:00Z',
      version: 3,
    },
    {
      settingKey: 'platform.retention_cap_pct',
      label: 'Default Agreement Retention Cap (%)',
      value: '10.0',
      description: 'Maximum default retention percentage recommended on residential/commercial dual agreements.',
      updatedAt: '2026-11-15T09:00:00Z',
      version: 2,
    },
    {
      settingKey: 'governance.dispute_sla_hours',
      label: 'Escalation First-Response SLA (Hours)',
      value: '48',
      description: 'Target administrative triage window for escalated Claim, Variation, and Handover disputes.',
      updatedAt: '2026-11-20T14:15:00Z',
      version: 1,
    },
    {
      settingKey: 'notifications.max_retry_attempts',
      label: 'Outbox Max Retry Attempts',
      value: '5',
      description: 'Maximum automatic delivery attempts before marking transactional outbox alerts Failed.',
      updatedAt: '2026-11-10T08:00:00Z',
      version: 1,
    },
    {
      settingKey: 'security.admin_mfa_session_minutes',
      label: 'Admin Privileged MFA Session TTL (Minutes)',
      value: '240',
      description: 'Idle and absolute ceiling before mandatory TOTP re-verification on Platform Admin.',
      updatedAt: '2026-11-01T10:30:00Z',
      version: 2,
    },
  ],
  templates: [
    {
      id: 'tpl-01',
      templateKey: 'CONTRACTOR_VERIFICATION_APPROVED',
      name: 'Contractor BRN/CIDA Approval Notice',
      subject: 'BuildZync Verification Approved — {{companyName}}',
      body: 'Congratulations {{companyName}}, your BRN ({{businessRegNo}}) and CIDA {{cidaGrade}} credentials have been verified. Your firm is now eligible for verified tender invitations.',
      locale: 'en',
      version: 2,
      status: 'Published',
      channel: 'Email',
      audience: 'Contractors',
      updatedAt: '2026-11-18T11:20:00Z',
    },
    {
      id: 'tpl-02',
      templateKey: 'ACCOUNT_SUSPENDED_POLICY',
      name: 'Account Restriction Governance Notice',
      subject: 'Important: BuildZync Account Access Restricted ({{policyRef}})',
      body: 'Dear {{fullName}}, your BuildZync access has been restricted under policy {{policyRef}}. Rationale: {{rationale}}. You may submit an appeal via the Compliance Desk.',
      locale: 'en',
      version: 3,
      status: 'Published',
      channel: 'InApp',
      audience: 'All Users',
      updatedAt: '2026-11-22T09:10:00Z',
    },
    {
      id: 'tpl-03',
      templateKey: 'DISPUTE_RULING_ISSUED',
      name: 'Dispute Escalation Ruling Notification',
      subject: 'Governance Ruling Issued for Case {{caseRef}}',
      body: 'Platform Administration has issued a ruling ({{disposition}}) on case {{caseRef}} for project {{projectRef}}. Directive: {{directiveSummary}}.',
      locale: 'en',
      version: 1,
      status: 'Draft',
      channel: 'InApp',
      audience: 'Project Owners & Contractors',
      updatedAt: '2026-12-01T15:00:00Z',
    },
  ],
  policies: [
    {
      id: 'pol-doc-01',
      title: 'Platform Privacy & Tenant Isolation Charter',
      docType: 'Privacy Governance',
      version: '2.1',
      content:
        '# Tenant Privacy Isolation Charter\n\n1. Platform Admin retains **zero default read access** to private site chats, contractor profit margins, Owner bank proofs, and private AI Vault documents.\n2. All administrative exports pass server allowlist redaction and append-only audit logging.',
      status: 'Published',
      publishedAt: '2026-11-18T08:00:00Z',
      updatedAt: '2026-11-18T08:00:00Z',
    },
    {
      id: 'pol-doc-02',
      title: 'CIDA & BRN Verification Adjudication Standard',
      docType: 'Compliance SOP',
      version: '1.4',
      content:
        '# Contractor Compliance SOP\n\n- Validate Registrar of Companies BRN against uploaded certificate.\n- Verify CIDA grading (`C1`–`C3`, `SP`) and expiry date.\n- Account suspension remains strictly independent from firm verification state.',
      status: 'Published',
      publishedAt: '2026-11-10T12:00:00Z',
      updatedAt: '2026-11-10T12:00:00Z',
    },
  ],
  serviceCategories: [
    {
      id: 'cat-01',
      slug: 'residential-villas',
      nameEn: 'Residential Villas',
      nameTa: 'குடியிருப்பு வில்லாக்கள்',
      nameSi: 'නේවාසික නිවාස ඉදිකිරීම්',
      status: 'Active',
      version: 2,
    },
    {
      id: 'cat-02',
      slug: 'commercial-structures',
      nameEn: 'Commercial Structures',
      nameTa: 'வணிக கட்டிடங்கள்',
      nameSi: 'වාණිජ ගොඩනැගිලි',
      status: 'Active',
      version: 1,
    },
    {
      id: 'cat-03',
      slug: 'mep-solar',
      nameEn: 'MEP & Solar Installations',
      nameTa: 'மின்சாரம் & சூரிய சக்தி',
      nameSi: 'විදුලි, ජලනල සහ සූර්ය බලශක්ති',
      status: 'Active',
      version: 1,
    },
    {
      id: 'cat-04',
      slug: 'waterproofing-roofing',
      nameEn: 'Waterproofing & Roofing',
      nameTa: 'நீர் தடுப்பு & கூரை',
      nameSi: 'ජල ආරක්ෂණ සහ වහල',
      status: 'Active',
      version: 1,
    },
    {
      id: 'cat-05',
      slug: 'heritage-restoration',
      nameEn: 'Heritage Timber & Masonry',
      nameTa: 'பாரம்பரிய மர வேலை',
      nameSi: 'පෞරාණික ප්‍රතිසංස්කරණ',
      status: 'Inactive',
      version: 1,
    },
  ],
  privacyRules: [
    {
      id: 'prv-01',
      domain: 'Project Private Chat Threads',
      restrictedData: 'Owner–Contractor messages, internal PM–Supervisor notes, voice drafts',
      enforcementLayer: 'API Projection + RLS Policy',
      status: 'Enforced',
    },
    {
      id: 'prv-02',
      domain: 'Contractor Commercial Margins & BOQ',
      restrictedData: 'Unit cost markups, supplier discounts, unsubmitted bid drafts',
      enforcementLayer: 'Tenant-Scoped Service Boundary',
      status: 'Enforced',
    },
    {
      id: 'prv-03',
      domain: 'Owner Financial & Contact PII',
      restrictedData: 'Bank transfer proof images, personal street coordinates, direct mobile',
      enforcementLayer: 'Metadata-Only Admin DTO Projection',
      status: 'Enforced',
    },
    {
      id: 'prv-04',
      domain: 'Company AI Knowledge Vault (RAG)',
      restrictedData: 'Corporate PDFs, winning BOQ embeddings (`company_ai_doc_chunks`)',
      enforcementLayer: 'Org-Claim pgvector Filter',
      status: 'Enforced',
    },
    {
      id: 'prv-05',
      domain: 'Unpublished Field Evidence',
      restrictedData: 'Draft daily site photos and internal snag notes prior to publication',
      enforcementLayer: 'Publication Gate Policy',
      status: 'Enforced',
    },
  ],
  activeSessions: [
    {
      sessionId: 'sess-adm-8841',
      ipAddressMasked: '112.134.xx.xx (Colombo)',
      userAgentSummary: 'Chrome 131 · Windows 11 Desktop',
      issuedAt: '2026-12-05T05:30:00Z',
      lastActivityAt: '2026-12-05T06:08:00Z',
      isCurrent: true,
    },
    {
      sessionId: 'sess-adm-8790',
      ipAddressMasked: '112.134.xx.xx (Colombo)',
      userAgentSummary: 'Edge 130 · Office Workstation',
      issuedAt: '2026-12-03T08:15:00Z',
      lastActivityAt: '2026-12-04T17:40:00Z',
      isCurrent: false,
    },
  ],
};

/**
 * Temporary swappable stub implementation of SystemSettingsService.
 */
@Injectable()
export class StubSystemSettingsService extends SystemSettingsService {
  private readonly authService = inject(AdminAuthService);
  private bundle: SystemSettingsBundle = structuredClone(INITIAL_BUNDLE);

  override getSettingsBundle(): Observable<SystemSettingsBundle> {
    return of(structuredClone(this.bundle)).pipe(delay(160));
  }

  override updatePlatformSetting(
    settingKey: string,
    value: string,
    expectedVersion: number,
  ): Observable<PlatformSettingItem> {
    const index = this.bundle.platformSettings.findIndex((s) => s.settingKey === settingKey);
    if (index === -1) {
      return this.failWith(404, 'SETTING_NOT_FOUND', `Setting ${settingKey} not found.`);
    }
    const existing = this.bundle.platformSettings[index];
    if (existing.version !== expectedVersion) {
      return this.failWith(409, 'VERSION_CONFLICT', 'Setting updated concurrently. Reload and retry.');
    }

    const updated: PlatformSettingItem = {
      ...existing,
      value: value.trim(),
      updatedAt: new Date().toISOString(),
      version: existing.version + 1,
    };
    this.bundle.platformSettings[index] = updated;
    return of(structuredClone(updated)).pipe(delay(160));
  }

  override saveNotificationTemplate(
    template: Partial<NotificationTemplate> & { id?: string },
  ): Observable<NotificationTemplate> {
    const now = new Date().toISOString();
    if (template.id) {
      const index = this.bundle.templates.findIndex((t) => t.id === template.id);
      if (index === -1) {
        return this.failWith(404, 'TEMPLATE_NOT_FOUND', 'Notification template not found.');
      }
      const existing = this.bundle.templates[index];
      const updated: NotificationTemplate = {
        ...existing,
        ...template,
        version: existing.version + 1,
        updatedAt: now,
      };
      this.bundle.templates[index] = updated;
      return of(structuredClone(updated)).pipe(delay(160));
    }

    const created: NotificationTemplate = {
      id: `tpl-${Date.now()}`,
      templateKey:
        template.templateKey?.trim() ||
        `CUSTOM_${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      name: template.name?.trim() || 'Untitled Template',
      subject: template.subject?.trim() || 'BuildZync Notification',
      body: template.body?.trim() || '',
      locale: template.locale ?? 'en',
      version: 1,
      status: 'Draft',
      channel: template.channel ?? 'InApp',
      audience: template.audience ?? 'All Users',
      updatedAt: now,
    };
    this.bundle.templates = [created, ...this.bundle.templates];
    return of(structuredClone(created)).pipe(delay(160));
  }

  override publishNotificationTemplate(templateId: string): Observable<NotificationTemplate> {
    const index = this.bundle.templates.findIndex((t) => t.id === templateId);
    if (index === -1) {
      return this.failWith(404, 'TEMPLATE_NOT_FOUND', 'Notification template not found.');
    }
    const existing = this.bundle.templates[index];
    const updated: NotificationTemplate = {
      ...existing,
      status: 'Published',
      version: existing.version + 1,
      updatedAt: new Date().toISOString(),
    };
    this.bundle.templates[index] = updated;
    return of(structuredClone(updated)).pipe(delay(150));
  }

  override savePolicyDocument(
    policy: Partial<PolicyDocument> & { id?: string },
  ): Observable<PolicyDocument> {
    const now = new Date().toISOString();
    const index = policy.id ? this.bundle.policies.findIndex((p) => p.id === policy.id) : -1;
    if (index === -1) {
      const created: PolicyDocument = {
        id: `pol-doc-${Date.now()}`,
        title: policy.title?.trim() || 'Untitled Governance Policy',
        docType: policy.docType?.trim() || 'Governance Policy',
        version: '1.0',
        content: policy.content?.trim() || '',
        status: policy.status ?? 'Published',
        publishedAt: policy.status === 'Draft' ? null : now,
        updatedAt: now,
      };
      this.bundle.policies = [created, ...this.bundle.policies];
      return of(structuredClone(created)).pipe(delay(160));
    }

    const existing = this.bundle.policies[index];
    const nextMinor = (Number.parseFloat(existing.version) + 0.1).toFixed(1);
    const nextStatus = policy.status ?? 'Published';
    const updated: PolicyDocument = {
      ...existing,
      ...policy,
      version: nextMinor,
      status: nextStatus,
      publishedAt: nextStatus === 'Published' ? now : existing.publishedAt,
      updatedAt: now,
    };
    this.bundle.policies[index] = updated;
    return of(structuredClone(updated)).pipe(delay(160));
  }

  override toggleServiceCategory(categoryId: string): Observable<ServiceCategory> {
    const index = this.bundle.serviceCategories.findIndex((c) => c.id === categoryId);
    if (index === -1) {
      return this.failWith(404, 'CATEGORY_NOT_FOUND', 'Service category not found.');
    }
    const existing = this.bundle.serviceCategories[index];
    const updated: ServiceCategory = {
      ...existing,
      status: existing.status === 'Active' ? 'Inactive' : 'Active',
      version: existing.version + 1,
    };
    this.bundle.serviceCategories[index] = updated;
    return of(structuredClone(updated)).pipe(delay(140));
  }

  override updateAdminProfile(
    request: AdminProfileUpdateRequest,
  ): Observable<AdminProfileUpdateRequest> {
    const currentSession = this.authService.session();
    if (currentSession.principal) {
      this.authService.setSession({
        accessToken: currentSession.accessToken,
        expiresAt: currentSession.expiresAt ?? new Date(Date.now() + 3600000).toISOString(),
        mfaVerified: currentSession.mfaVerified,
        principal: {
          ...currentSession.principal,
          fullName: request.fullName.trim(),
          email: request.email.trim(),
          phone: request.phone.trim(),
        },
      });
    }
    return of({ ...request }).pipe(delay(160));
  }

  override revokeOtherSessions(): Observable<{ revokedCount: number; newTokenVersion: number }> {
    const currentCount = this.bundle.activeSessions.filter((s) => !s.isCurrent).length;
    this.bundle.activeSessions = this.bundle.activeSessions.filter((s) => s.isCurrent);

    const currentSession = this.authService.session();
    let newTokenVersion = (currentSession.principal?.tokenVersion ?? 1) + 1;
    if (currentSession.principal) {
      newTokenVersion = currentSession.principal.tokenVersion + 1;
      this.authService.setSession({
        accessToken: currentSession.accessToken,
        expiresAt: currentSession.expiresAt ?? new Date(Date.now() + 3600000).toISOString(),
        mfaVerified: currentSession.mfaVerified,
        principal: {
          ...currentSession.principal,
          tokenVersion: newTokenVersion,
        },
      });
    }

    return of({ revokedCount: currentCount, newTokenVersion }).pipe(delay(180));
  }

  private failWith(status: number, code: string, message: string): Observable<never> {
    const error: ApiErrorEnvelope = { status, code, message };
    return throwError(() => error);
  }
}
