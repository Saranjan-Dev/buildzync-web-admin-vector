/**
 * System-wide BuildZync role identifiers.
 * Note: Platform Admin governs users, verification, permitted metadata,
 * announcements, audit logs, and controlled settings only.
 */
export type SystemRole =
  | 'ProjectOwner'
  | 'ContractorPM'
  | 'SiteEngineer'
  | 'SiteSupervisor'
  | 'PlatformAdmin';

/**
 * Dimension 1 — User account lifecycle & sanction state.
 * Strictly independent from BusinessVerificationState.
 */
export type UserAccountState = 'Pending' | 'Active' | 'Suspended';

/**
 * Dimension 2 — Contracting firm BRN/CIDA verification state.
 * Strictly independent from UserAccountState and Google OIDC status.
 */
export type BusinessVerificationState =
  | 'Unverified'
  | 'Pending Review'
  | 'Needs Information'
  | 'Verified'
  | 'Rejected'
  | 'Expired'
  | 'Revoked'
  | 'Appealed';

/**
 * Dimension 3 — Project lifecycle status.
 */
export type ProjectStatus =
  | 'Draft'
  | 'TenderReady'
  | 'Tendering'
  | 'DirectRequest'
  | 'AgreementPending'
  | 'Active'
  | 'OnHold'
  | 'Completed'
  | 'HandedOver'
  | 'Closed'
  | 'Cancelled'
  | 'PrivateInternal';

/**
 * Dimension 4 — Transactional notification outbox delivery state.
 */
export type NotificationDeliveryState = 'Queued' | 'Pending' | 'Sent' | 'Failed';

export type LocaleCode = 'en' | 'ta' | 'si';

/**
 * Supported dashboard aggregation periods (GAP-ADM-01).
 */
export type DashboardTimeframe = '30d' | '90d' | 'all';

export type AuditOutcome = 'Success' | 'Denied' | 'Failed';

export type AnnouncementAudience = 'All Users' | 'Project Owners' | 'Contractors';

export type AnnouncementStatus = 'Draft' | 'Scheduled' | 'Published';

export type NotificationChannel = 'InApp' | 'Email';

export type AdminNotificationCategory =
  | 'Finance'
  | 'Verification'
  | 'Tender'
  | 'Governance'
  | 'System';

export type ProjectComplianceStatus =
  | 'Compliant'
  | 'VerificationPending'
  | 'UnderAuditReview'
  | 'Restricted';

/**
 * Dimension 5 — Escalated Dispute & Governance Ruling enums.
 */
export type DisputeCategory = 'Claim' | 'Variation' | 'Handover';

export type DisputeStatus =
  | 'Escalated'
  | 'UnderReview'
  | 'EvidenceRequested'
  | 'Resolved'
  | 'Dismissed'
  | 'Closed';

export type DisputeSeverity = 'Critical' | 'High' | 'Medium';

export type DisputeRulingDisposition =
  | 'UpholdOwner'
  | 'UpholdContractor'
  | 'PartialAdjustment'
  | 'ReturnForRectification'
  | 'DismissEscalation';

/**
 * Dimension 6 — AI/RAG Governance enums across all 14 BuildZync AI capabilities.
 */
export type AiCapabilityScope = 'Owner' | 'Contractor' | 'Supervisor' | 'CrossApp';

export type AiReleaseGate = 'Production' | 'Beta' | 'ConditionalGated';

export type RagIndexHealthStatus = 'Healthy' | 'Degraded' | 'Reindexing' | 'Offline';
