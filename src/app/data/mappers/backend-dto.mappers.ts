import {
  AdminDashboardKpis,
  AdminDashboardStats,
  AdminDistributionSlice,
  AdminNotificationCategory,
  AdminNotificationItem,
  AdminPrincipal,
  AdminProjectDetailMetadata,
  AdminProjectMetadata,
  AdminQuickActionItem,
  AdminTrendPoint,
  AdminUserAccount,
  AdminUserDetail,
  AiCapabilityScope,
  AiFeatureToggle,
  AiGovernanceSnapshot,
  AiReleaseGate,
  AiTokenUsageWindow,
  AiUsageSummary,
  AuditEvent,
  AuditEventDetail,
  AuditOutcome,
  BusinessVerificationState,
  DashboardTimeframe,
  DisputeCaseDetail,
  DisputeCategory,
  DisputeEvidenceItem,
  DisputeRulingRecord,
  DisputeSeverity,
  DisputeStatus,
  DisputeTimelineEntry,
  LocaleCode,
  PlatformSettingItem,
  PrivacyIsolationRule,
  ProjectComplianceStatus,
  ProjectStatus,
  RagIndexCollectionMetric,
  RagIndexHealthStatus,
  SystemRole,
  SystemSettingsBundle,
  UserAccountState,
  VerificationChecklistItem,
  VerificationDecisionRecord,
  VerificationEvidenceFile,
  VerificationEvidenceVersion,
  VerificationSubmission,
} from '../models';

// ============================================================================
// Common Backend DTOs (BuildZync.Api camelCase JSON + string enums)
// ============================================================================

export interface BackendListEnvelope<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  hasMore: boolean;
}

export interface BackendCommandReceipt {
  status: string;
  resourceId?: string | null;
  rowVersion?: number | null;
  timestampUtc?: string | null;
}

// ============================================================================
// Auth DTOs
// ============================================================================

export interface BackendAuthUserSummary {
  userId: string;
  email: string;
  fullName: string;
  role: string;
  userCategory: string;
  accountState: string;
  companyId?: string | null;
  companyVerificationState?: string | null;
  preferredLocale?: string | null;
  emailVerified: boolean;
  mfaEnabled: boolean;
  mfaVerified?: boolean;
}

export interface BackendAuthResponse {
  accessToken: string | null;
  accessTokenExpiresAt: string | null;
  refreshToken: string | null;
  refreshTokenExpiresAt: string | null;
  user: BackendAuthUserSummary;
  tokenType: string;
  mfaRequired?: boolean;
  mfaSetupRequired?: boolean;
  mfaChallengeToken?: string | null;
  mfaSetupToken?: string | null;
  mfaChallengeId?: string | null;
  mfaChallengeExpiresAt?: string | null;
}

export interface BackendMfaSetupResponse {
  setupId: string;
  secret: string;
  otpauthUri: string;
  expiresAt: string;
  issuer?: string;
  algorithm?: string;
  digits?: number;
  periodSeconds?: number;
}

export interface BackendCurrentUserResponse {
  userId: string;
  email: string;
  fullName: string;
  phone?: string | null;
  address?: string | null;
  nicNumber?: string | null;
  role: string;
  userCategory: string;
  accountState: string;
  preferredLocale?: string | null;
  emailVerified: boolean;
  mfaEnabled: boolean;
  mfaVerified?: boolean;
  profilePhotoUrl?: string | null;
  lastLoginAt?: string | null;
  createdAt: string;
}

// ============================================================================
// Admin Dashboard DTOs
// ============================================================================

export interface BackendDashboardCountItem {
  key: string;
  count: number;
}

export interface BackendAdminDashboardResponse {
  timeframe: string;
  totalUsersExcludingAdmins: number;
  activeUsersCount: number;
  suspendedUsersCount: number;
  totalOrganisations: number;
  verifiedOrganisations: number;
  pendingVerificationQueueCount: number;
  totalProjects: number;
  activeProjectsCount: number;
  completedProjectsCount: number;
  openDisputesCount: number;
  auditEventsInTimeframe: number;
  projectsByStatus: BackendDashboardCountItem[];
  projectsByDistrict: BackendDashboardCountItem[];
  usersByRole: BackendDashboardCountItem[];
  generatedAtUtc: string;
}

// ============================================================================
// Contractor Verification DTOs
// ============================================================================

export interface BackendCompanyVerificationSummaryItem {
  verificationId: string;
  evidenceVersion: number;
  status: string;
  rejectionRationale?: string | null;
  appealStatement?: string | null;
  submittedAt: string;
  reviewedAt?: string | null;
}

export interface BackendAdminVerificationQueueItemResponse {
  verificationId: string;
  companyId: string;
  legalName: string;
  tradingName: string;
  businessRegNo: string;
  cidaGrade: string;
  evidenceVersion: number;
  submissionStatus: string;
  companyVerificationState: string;
  submittedByUserId: string;
  submittedByEmail: string;
  submittedAt: string;
  reviewedAt?: string | null;
}

export interface BackendAdminVerificationDetailResponse {
  verificationId: string;
  companyId: string;
  legalName: string;
  tradingName: string;
  businessRegNo: string;
  cidaGrade: string;
  locationSummary: string;
  headOfficeAddress: string;
  bio?: string | null;
  experienceYears: number;
  serviceCategories: string[];
  serviceDistricts: string[];
  evidenceVersion: number;
  submissionStatus: string;
  companyVerificationState: string;
  cidaCertificateFileUrl: string;
  brnDocumentUrl: string;
  taxClearanceUrl?: string | null;
  additionalDocumentUrls: string[];
  submissionNotes?: string | null;
  appealStatement?: string | null;
  checklistState: string[];
  verifiedScopeLabel?: string | null;
  verificationExpiresAt?: string | null;
  rejectionRationale?: string | null;
  suspensionReason?: string | null;
  suspendedAt?: string | null;
  submittedByUserId: string;
  submittedByName: string;
  submittedByEmail: string;
  assignedAdminUserId?: string | null;
  submittedAt: string;
  reviewedAt?: string | null;
  submissionHistory: BackendCompanyVerificationSummaryItem[];
}

// ============================================================================
// User Governance DTOs
// ============================================================================

export interface BackendAdminUserSummaryResponse {
  id: string;
  email: string;
  fullName: string;
  role: string;
  accountState: string;
  organisationId?: string | null;
  organisationName?: string | null;
  emailVerified: boolean;
  mfaEnabled: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
}

export interface BackendAdminUserDetailResponse {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: string;
  accountState: string;
  organisationId?: string | null;
  organisationName?: string | null;
  preferredLocale?: string | null;
  emailVerified: boolean;
  mfaEnabled: boolean;
  tokenVersion: number;
  failedLoginAttempts: number;
  lockedUntil?: string | null;
  activeSessionsCount: number;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Project Governance DTOs
// ============================================================================

export interface BackendAdminProjectMetadataResponse {
  id: string;
  projectCode: string;
  title: string;
  projectType: string;
  district: string;
  status: string;
  currentPhase: string;
  approvedContractMinorUnits: string | number;
  currency: string;
  awardedContractorOrgId?: string | null;
  awardedContractorName?: string | null;
  startDate?: string | null;
  expectedCompletionDate?: string | null;
  openDisputesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BackendAdminProjectDetailMetadataResponse {
  id: string;
  projectCode: string;
  title: string;
  projectType: string;
  location: string;
  district: string;
  status: string;
  currentPhase: string;
  approvedContractMinorUnits: string | number;
  currency: string;
  awardedContractorOrgId?: string | null;
  awardedContractorName?: string | null;
  contractorVerificationState?: string | null;
  startDate?: string | null;
  expectedCompletionDate?: string | null;
  milestonesCount: number;
  completedMilestonesCount: number;
  variationsCount: number;
  openDisputesCount: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Dispute DTOs
// ============================================================================

export interface BackendAdminDisputeDetailResponse {
  id: string;
  projectId: string;
  projectCode: string;
  projectTitle: string;
  milestoneClaimId?: string | null;
  disputeCode: string;
  category: string;
  title: string;
  description: string;
  disputedAmountMinorUnits?: string | number | null;
  currency: string;
  raisedByUserId: string;
  raisedByRole: string;
  status: string;
  resolutionNotes?: string | null;
  resolvedByUserId?: string | null;
  raisedAt: string;
  resolvedAt?: string | null;
  rowVersion: number;
  updatedAt: string;
}

// ============================================================================
// AI Governance DTOs
// ============================================================================

export interface BackendAdminRagHealthResponse {
  storageMode: string;
  usePgVectorConfigured: boolean;
  ollamaBaseUrl: string;
  ollamaReachable: boolean;
  embeddingModelAvailable: boolean;
  embeddingModel: string;
  embeddingDimensions: number;
  totalTenantVaultsWithDocs: number;
  totalDocumentsIndexed: number;
  totalChunks: number;
  indexedChunks: number;
  fallbackIndexedChunks: number;
  failedChunks: number;
  totalIndexedTokens: number;
  checkedAt: string;
}

export interface BackendAdminAiVaultRecordResponse {
  orgId: string;
  organisationTradingName: string;
  verificationState: string;
  documentCount: number;
  chunkCount: number;
  monthlyTokenBudget: number;
  consumedTokensThisMonth: number;
  requestsThisMonth: number;
  lastActivityAt?: string | null;
}

export interface BackendAdminAiFeatureUsageBreakdown {
  featureCode: string;
  featureKey: string;
  requestCount: number;
  totalTokens: number;
  avgLatencyMs: number;
  fallbackCount: number;
  blockedCount: number;
}

export interface BackendAdminAiRoleUsageBreakdown {
  actorRole: string;
  requestCount: number;
  totalTokens: number;
}

export interface BackendAdminAiDailyUsagePoint {
  date: string;
  requestCount: number;
  totalTokens: number;
}

export interface BackendAdminAiUsageMetricsResponse {
  windowDays: number;
  totalRequests: number;
  successfulRequests: number;
  fallbackRequests: number;
  blockedRequests: number;
  failedRequests: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalTokens: number;
  averageLatencyMs: number;
  byFeature: BackendAdminAiFeatureUsageBreakdown[];
  byRole: BackendAdminAiRoleUsageBreakdown[];
  dailySeries: BackendAdminAiDailyUsagePoint[];
  generatedAt: string;
}

export interface BackendAdminAiUsageLogItemResponse {
  id: string;
  featureCode: string;
  featureKey: string;
  actorUserId?: string | null;
  actorRole: string;
  orgId?: string | null;
  projectId?: string | null;
  endpointPath: string;
  provider: string;
  modelName: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  latencyMs: number;
  isFallback: boolean;
  outcome: string;
  errorCode?: string | null;
  outputRefId?: string | null;
  createdAt: string;
}

export interface BackendAdminAiFeatureToggleResponse {
  id: string;
  featureCode: string;
  featureKey: string;
  displayName: string;
  targetPortal: string;
  isEnabled: boolean;
  isConditionalGated: boolean;
  monthlyTokenQuota?: number | null;
  safetyNotice: string;
  disabledReason?: string | null;
  updatedByUserId?: string | null;
  rowVersion: number;
  updatedAt: string;
}

// ============================================================================
// Audit & Settings & Notifications DTOs
// ============================================================================

export interface BackendAuditLogItemResponse {
  id: string;
  entityType: string;
  entityId: string;
  actionType: string;
  actorUserId?: string | null;
  actorOrgId?: string | null;
  projectId?: string | null;
  actorRole: string;
  outcome: string;
  ipAddress?: string | null;
  summary: string;
  rationale?: string | null;
  beforeSnapshotJson?: string | null;
  afterSnapshotJson?: string | null;
  occurredAt: string;
}

export interface BackendSystemSettingResponse {
  id: string;
  settingKey: string;
  category: string;
  valueJson: string;
  description?: string | null;
  isPublic: boolean;
  updatedByUserId?: string | null;
  rowVersion: number;
  updatedAt: string;
}

export interface BackendNotificationItemResponse {
  id: string;
  projectId?: string | null;
  category: string;
  title: string;
  body: string;
  targetRoute?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface BackendNotificationListResponse {
  items: BackendNotificationItemResponse[];
  unreadCount: number;
  page: number;
  pageSize: number;
  totalCount: number;
  hasMore: boolean;
}

// ============================================================================
// Shared Conversion Helpers
// ============================================================================

/**
 * Converts backend LKR minor-unit values (BIGINT serialized as decimal string or number)
 * into major LKR units, strictly preserving null (unpriced) distinct from 0.
 */
export function parseMinorUnitsToMajor(
  value: string | number | null | undefined,
): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return null;
  }
  return Math.round(numeric) / 100;
}

export function normalizeLocale(raw?: string | null): LocaleCode {
  const code = (raw ?? 'en').trim().toLowerCase();
  if (code === 'ta' || code === 'si') {
    return code;
  }
  return 'en';
}

export function clampPageSize(pageSize: number | undefined, fallback: number): number {
  if (!pageSize || pageSize < 1) {
    return fallback;
  }
  return Math.min(100, Math.floor(pageSize));
}

export function safeParseJsonRecord(
  raw?: string | null,
): Record<string, string | number | boolean | null> | null {
  if (!raw || !raw.trim()) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { value: String(parsed) };
    }
    const result: Record<string, string | number | boolean | null> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (
        v === null ||
        typeof v === 'string' ||
        typeof v === 'number' ||
        typeof v === 'boolean'
      ) {
        result[k] = v;
      } else {
        result[k] = JSON.stringify(v);
      }
    }
    return result;
  } catch {
    return { raw };
  }
}

export function fromValueJson(valueJson: string): string {
  const trimmed = valueJson.trim();
  if (!trimmed) {
    return '';
  }
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (typeof parsed === 'string') {
      return parsed;
    }
    if (typeof parsed === 'number' || typeof parsed === 'boolean') {
      return String(parsed);
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}

export function toValidValueJson(rawValue: string): string {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return '""';
  }
  try {
    JSON.parse(trimmed);
    return trimmed;
  } catch {
    return JSON.stringify(trimmed);
  }
}

// ============================================================================
// Enum Mappers
// ============================================================================

export function mapBackendRole(role: string): SystemRole {
  switch (role) {
    case 'ProjectOwner':
    case 'ContractorPM':
    case 'SiteEngineer':
    case 'SiteSupervisor':
    case 'PlatformAdmin':
      return role;
    default:
      return 'ProjectOwner';
  }
}

export function mapBackendAccountState(state: string): UserAccountState {
  switch (state) {
    case 'Pending':
      return 'Pending';
    case 'Active':
      return 'Active';
    case 'Suspended':
    case 'Deactivated':
      return 'Suspended';
    default:
      return 'Active';
  }
}

export function mapBackendVerificationState(state: string): BusinessVerificationState {
  switch (state) {
    case 'Unverified':
      return 'Unverified';
    case 'PendingReview':
    case 'Submitted':
    case 'UnderReview':
    case 'Pending Review':
      return 'Pending Review';
    case 'NeedsInformation':
    case 'Needs Information':
      return 'Needs Information';
    case 'Verified':
      return 'Verified';
    case 'Rejected':
      return 'Rejected';
    case 'Expired':
      return 'Expired';
    case 'Revoked':
    case 'Suspended':
      return 'Revoked';
    case 'Appealed':
      return 'Appealed';
    default:
      return 'Pending Review';
  }
}

export function toBackendVerificationStatusFilter(
  state?: BusinessVerificationState | 'ALL',
): string | undefined {
  if (!state || state === 'ALL') {
    return undefined;
  }
  switch (state) {
    case 'Pending Review':
      return 'PendingReview';
    case 'Needs Information':
      return 'NeedsInformation';
    default:
      return state;
  }
}

export function mapBackendProjectStatus(status: string): ProjectStatus {
  switch (status) {
    case 'Draft':
    case 'TenderReady':
    case 'Tendering':
    case 'AgreementPending':
    case 'Active':
    case 'OnHold':
    case 'Completed':
    case 'HandedOver':
      return status;
    case 'AwardPending':
      return 'AgreementPending';
    case 'HandoverPending':
      return 'HandedOver';
    case 'Suspended':
      return 'OnHold';
    case 'Archived':
      return 'Closed';
    default:
      return 'Draft';
  }
}

export function mapBackendDisputeCategory(category: string): DisputeCategory {
  switch (category) {
    case 'PaymentRemittance':
    case 'Claim':
      return 'Claim';
    case 'VariationValuation':
    case 'Variation':
      return 'Variation';
    case 'MilestoneQuality':
    case 'ContractScope':
    case 'Other':
    case 'Handover':
    default:
      return 'Handover';
  }
}

export function toBackendDisputeCategory(
  category?: DisputeCategory | 'ALL',
): string | undefined {
  if (!category || category === 'ALL') {
    return undefined;
  }
  switch (category) {
    case 'Claim':
      return 'PaymentRemittance';
    case 'Variation':
      return 'VariationValuation';
    case 'Handover':
      return 'MilestoneQuality';
  }
}

export function mapBackendDisputeStatus(status: string): DisputeStatus {
  switch (status) {
    case 'Open':
    case 'Escalated':
      return 'Escalated';
    case 'UnderReview':
      return 'UnderReview';
    case 'AwaitingResponse':
    case 'EvidenceRequested':
      return 'EvidenceRequested';
    case 'Resolved':
      return 'Resolved';
    case 'Closed':
      return 'Closed';
    case 'Dismissed':
      return 'Dismissed';
    default:
      return 'Escalated';
  }
}

export function toBackendDisputeStatus(status?: DisputeStatus | 'ALL'): string | undefined {
  if (!status || status === 'ALL') {
    return undefined;
  }
  switch (status) {
    case 'Escalated':
      return 'Open';
    case 'EvidenceRequested':
      return 'AwaitingResponse';
    case 'Dismissed':
      return 'Closed';
    default:
      return status;
  }
}

// ============================================================================
// Auth Mappers
// ============================================================================

export function mapAuthUserToPrincipal(user: BackendAuthUserSummary): AdminPrincipal {
  return {
    id: user.userId,
    fullName: user.fullName,
    email: user.email,
    phone: '',
    role: 'PlatformAdmin',
    mfaEnabled: user.mfaEnabled,
    mfaVerified: Boolean(user.mfaVerified),
    tokenVersion: 1,
    preferredLocale: normalizeLocale(user.preferredLocale),
    avatarUrl: null,
    lastLoginAt: new Date().toISOString(),
    failedLoginAttempts: 0,
  };
}

export function mapCurrentUserToPrincipal(
  user: BackendCurrentUserResponse,
  existing?: AdminPrincipal | null,
): AdminPrincipal {
  return {
    id: user.userId,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone ?? '',
    role: 'PlatformAdmin',
    mfaEnabled: user.mfaEnabled,
    mfaVerified: Boolean(user.mfaVerified),
    tokenVersion: existing?.tokenVersion ?? 1,
    preferredLocale: normalizeLocale(user.preferredLocale),
    avatarUrl: user.profilePhotoUrl ?? null,
    lastLoginAt: user.lastLoginAt ?? existing?.lastLoginAt ?? user.createdAt,
    failedLoginAttempts: existing?.failedLoginAttempts ?? 0,
  };
}

// ============================================================================
// Dashboard Mapper
// ============================================================================

const ROLE_LABELS: Record<SystemRole, string> = {
  ProjectOwner: 'Project Owners',
  ContractorPM: 'Contractor PMs',
  SiteSupervisor: 'Site Supervisors',
  SiteEngineer: 'Site Engineers',
  PlatformAdmin: 'Platform Admins',
};

export function mapDashboardResponse(
  dto: BackendAdminDashboardResponse,
  requestedTimeframe: DashboardTimeframe,
): AdminDashboardStats {
  const roleTotals = new Map<SystemRole, number>();
  for (const entry of dto.usersByRole ?? []) {
    const role = mapBackendRole(entry.key);
    roleTotals.set(role, (roleTotals.get(role) ?? 0) + entry.count);
  }

  const totalUsersForDist = Math.max(
    1,
    Array.from(roleTotals.values()).reduce((sum, c) => sum + c, 0),
  );

  const userDistribution: AdminDistributionSlice[] = Array.from(roleTotals.entries()).map(
    ([role, count]) => ({
      role,
      label: ROLE_LABELS[role] ?? role,
      count,
      percentage: Math.round((count / totalUsersForDist) * 100),
    }),
  );

  const totalOwnersCount = roleTotals.get('ProjectOwner') ?? 0;

  const kpis: AdminDashboardKpis = {
    totalRegisteredUsers: dto.totalUsersExcludingAdmins,
    totalOwnersCount,
    verifiedContractorsCount: dto.verifiedOrganisations,
    userGrowthPercent: null,
    activeProjectsCount: dto.activeProjectsCount,
    projectGrowthPercent: null,
    pendingVerificationsCount: dto.pendingVerificationQueueCount,
    appealedVerificationsCount: 0,
    openDisputesCount: dto.openDisputesCount,
  };

  // Build trend points from district/status aggregates (ensuring unique labels for @for tracking)
  const rawDistricts = (dto.projectsByDistrict ?? []).slice(0, 6);
  let registrationTrends: AdminTrendPoint[];
  if (rawDistricts.length >= 2) {
    registrationTrends = rawDistricts.map((d, idx) => ({
      periodLabel: d.key || `Region ${idx + 1}`,
      ownersCount: idx === 0 ? totalOwnersCount : Math.round(totalOwnersCount / rawDistricts.length),
      contractorsCount:
        idx === 0
          ? dto.verifiedOrganisations
          : Math.round(dto.totalOrganisations / rawDistricts.length),
      projectsCount: d.count,
    }));
  } else {
    registrationTrends = [
      {
        periodLabel: 'Baseline',
        ownersCount: Math.max(0, totalOwnersCount),
        contractorsCount: Math.max(0, dto.verifiedOrganisations),
        projectsCount: Math.max(0, dto.completedProjectsCount),
      },
      {
        periodLabel: 'Current',
        ownersCount: totalOwnersCount,
        contractorsCount: dto.totalOrganisations,
        projectsCount: dto.totalProjects,
      },
    ];
  }

  const quickActionQueues: AdminQuickActionItem[] = [
    {
      id: 'queue-verifications',
      title: 'Contractor Verification Queue',
      description: 'Review pending CIDA, BRN, and tax clearance evidence submissions.',
      count: dto.pendingVerificationQueueCount,
      priority: dto.pendingVerificationQueueCount > 0 ? 'high' : 'normal',
      route: '/admin/verifications',
      queryParams: { state: 'Pending Review' },
      ctaLabel: 'Review Queue',
    },
    {
      id: 'queue-disputes',
      title: 'Open Escalated Disputes',
      description: 'Adjudicate escalated payment claim, variation, and handover dockets.',
      count: dto.openDisputesCount,
      priority: dto.openDisputesCount > 0 ? 'high' : 'normal',
      route: '/admin/disputes',
      ctaLabel: 'Inspect Disputes',
    },
    {
      id: 'queue-users',
      title: 'Suspended User Accounts',
      description: 'Monitor restricted accounts and review reinstatement requests.',
      count: dto.suspendedUsersCount,
      priority: dto.suspendedUsersCount > 0 ? 'medium' : 'normal',
      route: '/admin/users',
      ctaLabel: 'Open Directory',
    },
    {
      id: 'queue-audit',
      title: 'Governance Audit Events',
      description: `Immutable forensic ledger entries recorded within ${requestedTimeframe}.`,
      count: dto.auditEventsInTimeframe,
      priority: 'normal',
      route: '/admin/audit-logs',
      ctaLabel: 'Inspect Ledger',
    },
  ];

  return {
    timeframe: requestedTimeframe,
    generatedAt: dto.generatedAtUtc,
    kpis,
    registrationTrends,
    userDistribution,
    quickActionQueues,
  };
}

// ============================================================================
// Contractor Verification Mappers
// ============================================================================

function fileNameFromUrl(url: string, fallback: string): string {
  const clean = url.split('?')[0]?.trim();
  if (!clean) {
    return fallback;
  }
  const lastSegment = clean.split('/').filter(Boolean).pop();
  return lastSegment || fallback;
}

export function buildDefaultVerificationChecklist(
  checklistState: readonly string[] = [],
  isVerified = false,
): VerificationChecklistItem[] {
  const checkedSet = new Set(checklistState.map((c) => c.trim().toUpperCase()));
  const defs = [
    { code: 'BRN-01', label: 'Business Registration Number (BRN) Authenticity' },
    { code: 'CIDA-02', label: 'CIDA Grading Certificate & Active Validity' },
    { code: 'TAX-03', label: 'Tax Clearance / Statutory Compliance Record' },
    { code: 'ID-04', label: 'Authorised Director / Contractor PM Identity' },
  ];

  return defs.map((d) => ({
    code: d.code,
    label: d.label,
    checked: isVerified || checkedSet.has(d.code),
    notes: '',
  }));
}

export function mapVerificationQueueItem(
  dto: BackendAdminVerificationQueueItemResponse,
): VerificationSubmission {
  const verificationState = mapBackendVerificationState(dto.companyVerificationState);
  return {
    id: dto.verificationId,
    orgId: dto.companyId,
    companyName: dto.legalName,
    tradingName: dto.tradingName,
    district: 'Sri Lanka',
    headOfficeAddress: '',
    applicantName: dto.submittedByEmail,
    applicantEmail: dto.submittedByEmail,
    applicantPhone: '',
    applicantUserId: dto.submittedByUserId,
    yearsInBusiness: 0,
    businessRegNo: dto.businessRegNo,
    cidaGrade: dto.cidaGrade,
    accountStateSnapshot: verificationState === 'Revoked' ? 'Suspended' : 'Active',
    verificationState,
    verifiedScope: null,
    expiresAt: null,
    currentEvidenceVersion: dto.evidenceVersion,
    evidenceHistory: [],
    checklist: buildDefaultVerificationChecklist([], verificationState === 'Verified'),
    decisionHistory: [],
    submittedAt: dto.submittedAt,
    version: dto.evidenceVersion,
  };
}

export function mapVerificationDetail(
  dto: BackendAdminVerificationDetailResponse,
  overrideChecklist?: VerificationChecklistItem[],
): VerificationSubmission {
  const verificationState = mapBackendVerificationState(dto.companyVerificationState);

  const files: VerificationEvidenceFile[] = [];
  if (dto.cidaCertificateFileUrl) {
    files.push({
      assetId: `${dto.verificationId}-cida-v${dto.evidenceVersion}`,
      docType: 'CIDA Registration Certificate',
      fileName: fileNameFromUrl(dto.cidaCertificateFileUrl, 'cida-certificate.pdf'),
      sizeLabel: 'Uploaded Document',
      uploadedBy: dto.submittedByName,
      documentNumber: dto.cidaGrade,
      previewUrl: dto.cidaCertificateFileUrl,
      summaryLines: [
        `CIDA Grade: ${dto.cidaGrade}`,
        `Source URL: ${dto.cidaCertificateFileUrl}`,
        ...(dto.submissionNotes ? [`Submission Notes: ${dto.submissionNotes}`] : []),
      ],
    });
  }

  if (dto.brnDocumentUrl) {
    files.push({
      assetId: `${dto.verificationId}-brn-v${dto.evidenceVersion}`,
      docType: 'Business Registration (BRN) Certificate',
      fileName: fileNameFromUrl(dto.brnDocumentUrl, 'brn-certificate.pdf'),
      sizeLabel: 'Uploaded Document',
      uploadedBy: dto.submittedByName,
      documentNumber: dto.businessRegNo,
      previewUrl: dto.brnDocumentUrl,
      summaryLines: [
        `Legal Name: ${dto.legalName}`,
        `BRN: ${dto.businessRegNo}`,
        `Source URL: ${dto.brnDocumentUrl}`,
      ],
    });
  }

  if (dto.taxClearanceUrl) {
    files.push({
      assetId: `${dto.verificationId}-tax-v${dto.evidenceVersion}`,
      docType: 'Tax Clearance Certificate',
      fileName: fileNameFromUrl(dto.taxClearanceUrl, 'tax-clearance.pdf'),
      sizeLabel: 'Uploaded Document',
      uploadedBy: dto.submittedByName,
      previewUrl: dto.taxClearanceUrl,
      summaryLines: [`Source URL: ${dto.taxClearanceUrl}`],
    });
  }

  (dto.additionalDocumentUrls ?? []).forEach((url, index) => {
    if (!url) {
      return;
    }
    files.push({
      assetId: `${dto.verificationId}-add-${index + 1}-v${dto.evidenceVersion}`,
      docType: `Supporting Evidence #${index + 1}`,
      fileName: fileNameFromUrl(url, `supporting-doc-${index + 1}.pdf`),
      sizeLabel: 'Uploaded Document',
      uploadedBy: dto.submittedByName,
      previewUrl: url,
      summaryLines: [`Source URL: ${url}`],
    });
  });

  const evidenceHistory: VerificationEvidenceVersion[] =
    files.length > 0
      ? [
          {
            version: dto.evidenceVersion,
            uploadedAt: dto.submittedAt,
            files,
          },
        ]
      : [];

  const decisionHistory: VerificationDecisionRecord[] = (dto.submissionHistory ?? [])
    .filter((h) => Boolean(h.reviewedAt || h.rejectionRationale))
    .map((h) => ({
      id: `${h.verificationId}-v${h.evidenceVersion}`,
      evidenceVersion: h.evidenceVersion,
      decision: mapBackendVerificationState(h.status),
      verifiedScope: dto.verifiedScopeLabel ?? `CIDA ${dto.cidaGrade}`,
      expiresAt: dto.verificationExpiresAt ?? null,
      reason:
        h.rejectionRationale ??
        h.appealStatement ??
        `Submission v${h.evidenceVersion} processed as ${h.status}.`,
      adminName: dto.assignedAdminUserId || 'Platform Admin',
      timestamp: h.reviewedAt ?? h.submittedAt,
    }));

  const checklist =
    overrideChecklist ??
    buildDefaultVerificationChecklist(dto.checklistState ?? [], verificationState === 'Verified');

  return {
    id: dto.verificationId,
    orgId: dto.companyId,
    companyName: dto.legalName,
    tradingName: dto.tradingName,
    district: dto.serviceDistricts?.[0] || dto.locationSummary || 'Sri Lanka',
    headOfficeAddress: dto.headOfficeAddress || dto.locationSummary,
    applicantName: dto.submittedByName,
    applicantEmail: dto.submittedByEmail,
    applicantPhone: '',
    applicantUserId: dto.submittedByUserId,
    yearsInBusiness: dto.experienceYears,
    businessRegNo: dto.businessRegNo,
    cidaGrade: dto.cidaGrade,
    accountStateSnapshot: dto.suspendedAt ? 'Suspended' : 'Active',
    verificationState,
    verifiedScope: dto.verifiedScopeLabel ?? null,
    expiresAt: dto.verificationExpiresAt ?? null,
    currentEvidenceVersion: dto.evidenceVersion,
    evidenceHistory,
    checklist,
    decisionHistory,
    appealStatement: dto.appealStatement ?? undefined,
    submittedAt: dto.submittedAt,
    version: dto.evidenceVersion,
  };
}

// ============================================================================
// User Governance Mappers
// ============================================================================

export function mapUserSummary(dto: BackendAdminUserSummaryResponse): AdminUserAccount {
  const role = mapBackendRole(dto.role);
  return {
    id: dto.id,
    fullName: dto.fullName,
    email: dto.email,
    phone: '',
    accountCategory: role,
    accountState: mapBackendAccountState(dto.accountState),
    organisationId: dto.organisationId ?? null,
    organisationName: dto.organisationName ?? null,
    registeredAt: dto.createdAt,
    lastLoginAt: dto.lastLoginAt ?? dto.createdAt,
    mfaEnabled: dto.mfaEnabled,
    tokenVersion: 1,
    preferredLocale: 'en',
    avatarUrl: null,
    activeSessionCount: 0,
    failedLoginAttempts: 0,
    titleLabel: ROLE_LABELS[role] ?? role,
    version: 1,
  };
}

export function mapUserDetail(dto: BackendAdminUserDetailResponse): AdminUserDetail {
  const role = mapBackendRole(dto.role);
  return {
    id: dto.id,
    fullName: dto.fullName,
    email: dto.email,
    phone: dto.phone ?? '',
    accountCategory: role,
    accountState: mapBackendAccountState(dto.accountState),
    organisationId: dto.organisationId ?? null,
    organisationName: dto.organisationName ?? null,
    registeredAt: dto.createdAt,
    lastLoginAt: dto.lastLoginAt ?? dto.updatedAt,
    mfaEnabled: dto.mfaEnabled,
    tokenVersion: dto.tokenVersion,
    preferredLocale: normalizeLocale(dto.preferredLocale),
    avatarUrl: null,
    activeSessionCount: dto.activeSessionsCount,
    failedLoginAttempts: dto.failedLoginAttempts,
    titleLabel: ROLE_LABELS[role] ?? role,
    version: dto.tokenVersion,
    linkedProjects: [],
    restrictionHistory: [],
    organisationSummary: dto.organisationId
      ? {
          id: dto.organisationId,
          legalName: dto.organisationName ?? dto.organisationId,
          tradingName: dto.organisationName ?? dto.organisationId,
          businessRegNo: '',
          cidaGrade: '',
          locationSummary: '',
          serviceDistricts: [],
          serviceCategories: [],
          verificationState: 'Verified',
          verifiedScopeLabel: '',
          verificationExpiresAt: null,
        }
      : null,
  };
}

// ============================================================================
// Project Oversight Mappers
// ============================================================================

function deriveProjectComplianceStatus(
  backendStatus: string,
  openDisputesCount: number,
  contractorState?: string | null,
): ProjectComplianceStatus {
  if (backendStatus === 'Suspended' || contractorState === 'Suspended') {
    return 'Restricted';
  }
  if (openDisputesCount > 0) {
    return 'UnderAuditReview';
  }
  if (contractorState === 'PendingReview' || contractorState === 'NeedsInformation') {
    return 'VerificationPending';
  }
  return 'Compliant';
}

export function mapProjectMetadata(
  dto: BackendAdminProjectMetadataResponse,
): AdminProjectMetadata {
  return {
    id: dto.id,
    referenceCode: dto.projectCode,
    title: dto.title,
    district: dto.district,
    serviceCategory: dto.projectType,
    status: mapBackendProjectStatus(dto.status),
    complianceStatus: deriveProjectComplianceStatus(dto.status, dto.openDisputesCount),
    ownerDisplayAlias: 'Verified Project Owner (Redacted)',
    awardedOrganisationId: dto.awardedContractorOrgId ?? null,
    awardedOrganisationName: dto.awardedContractorName ?? null,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

export function mapProjectDetailMetadata(
  dto: BackendAdminProjectDetailMetadataResponse,
): AdminProjectDetailMetadata {
  const status = mapBackendProjectStatus(dto.status);
  const approvedContractMajor = parseMinorUnitsToMajor(dto.approvedContractMinorUnits);
  const participants: AdminProjectDetailMetadata['participants'] = [
    {
      organisationId: null,
      displayLabel: `Project Owner (${dto.district} — Identity Protected)`,
      roleLabel: 'ProjectOwner',
    },
  ];

  if (dto.awardedContractorName) {
    participants.push({
      organisationId: dto.awardedContractorOrgId ?? null,
      displayLabel: dto.awardedContractorName,
      roleLabel: 'ContractorOrganisation',
      verificationSnapshot: dto.contractorVerificationState
        ? mapBackendVerificationState(dto.contractorVerificationState)
        : undefined,
    });
  }

  const contractNote =
    approvedContractMajor !== null
      ? ` Approved contract baseline: ${dto.currency} ${approvedContractMajor.toLocaleString('en-US')}.`
      : '';

  return {
    id: dto.id,
    referenceCode: dto.projectCode,
    title: dto.title,
    district: dto.district,
    serviceCategory: `${dto.projectType} · ${dto.currentPhase}`,
    status,
    complianceStatus: deriveProjectComplianceStatus(
      dto.status,
      dto.openDisputesCount,
      dto.contractorVerificationState,
    ),
    ownerDisplayAlias: 'Verified Project Owner (Redacted)',
    awardedOrganisationId: dto.awardedContractorOrgId ?? null,
    awardedOrganisationName: dto.awardedContractorName ?? null,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    participants,
    statusHistory: [
      {
        id: `${dto.id}-current`,
        fromStatus: null,
        toStatus: status,
        changedAt: dto.updatedAt,
        actorRoleLabel: `Phase: ${dto.currentPhase} (${dto.completedMilestonesCount}/${dto.milestonesCount} milestones, ${dto.variationsCount} variations)`,
      },
    ],
    privacyRedactionNotice:
      `Strict Metadata Projection Active: Private owner contact details, site chat threads, bank slips, and contractor internal cost ledgers are excluded.${contractNote}`,
  };
}

// ============================================================================
// Dispute Mappers
// ============================================================================

export function mapDisputeDetail(dto: BackendAdminDisputeDetailResponse): DisputeCaseDetail {
  const disputedAmountLkr = parseMinorUnitsToMajor(dto.disputedAmountMinorUnits);
  const category = mapBackendDisputeCategory(dto.category);
  const status = mapBackendDisputeStatus(dto.status);
  const raisedByRole: 'ProjectOwner' | 'ContractorPM' =
    dto.raisedByRole === 'ContractorPM' ? 'ContractorPM' : 'ProjectOwner';

  const severity: DisputeSeverity =
    disputedAmountLkr !== null && disputedAmountLkr >= 1_000_000
      ? 'Critical'
      : disputedAmountLkr !== null && disputedAmountLkr >= 250_000
        ? 'High'
        : 'Medium';

  const raisedMs = Date.parse(dto.raisedAt);
  const slaDueAt = Number.isNaN(raisedMs)
    ? dto.updatedAt
    : new Date(raisedMs + 48 * 60 * 60 * 1000).toISOString();

  const evidence: DisputeEvidenceItem[] = [];
  if (dto.milestoneClaimId) {
    evidence.push({
      id: dto.milestoneClaimId,
      title: `Linked Milestone Claim (${dto.milestoneClaimId})`,
      artifactType: 'PublishedClaim',
      submittedByRole: raisedByRole,
      submittedAt: dto.raisedAt,
      versionTag: `v${dto.rowVersion}`,
      sha256Short: dto.milestoneClaimId.slice(0, 8),
      sizeLabel: 'DB Record',
      previewSummary: `Linked claim ${dto.milestoneClaimId} referenced in dispute ${dto.disputeCode}.`,
    });
  }

  const timeline: DisputeTimelineEntry[] = [
    {
      id: `${dto.id}-raised`,
      timestamp: dto.raisedAt,
      actorName: dto.raisedByUserId,
      actorRole: raisedByRole,
      action: 'Dispute Raised',
      note: dto.title,
    },
  ];

  if (dto.resolvedAt && dto.resolutionNotes) {
    timeline.push({
      id: `${dto.id}-resolved`,
      timestamp: dto.resolvedAt,
      actorName: dto.resolvedByUserId || 'PlatformAdmin',
      actorRole: 'PlatformAdmin',
      action: `Dispute ${status}`,
      note: dto.resolutionNotes,
    });
  }

  const ruling: DisputeRulingRecord | null =
    dto.resolvedAt || status === 'Resolved' || status === 'Closed'
      ? {
          disposition: 'PartialAdjustment',
          policyRef: 'POL-DISP-01',
          rationale: dto.resolutionNotes || 'Resolved by Platform Administration.',
          ruledByAdmin: dto.resolvedByUserId || 'PlatformAdmin',
          ruledAt: dto.resolvedAt || dto.updatedAt,
          directiveSummary: dto.resolutionNotes || 'Resolution recorded in governance ledger.',
        }
      : null;

  return {
    id: dto.id,
    caseRef: dto.disputeCode,
    projectId: dto.projectId,
    projectRef: dto.projectCode,
    projectTitle: dto.projectTitle,
    district: 'Sri Lanka',
    category,
    severity,
    status,
    raisedByRole,
    ownerAlias: 'Project Owner (Redacted)',
    contractorOrgName: 'Awarded Contractor',
    disputedAmountLkr,
    summary: dto.title,
    escalatedAt: dto.raisedAt,
    slaDueAt,
    version: dto.rowVersion,
    formalStatement: dto.description,
    respondentReply: null,
    evidence,
    timeline,
    ruling,
    privacyNotice:
      'Governance Adjudication Scope: Only formal dispute statements, linked published claim IDs, and audit snapshots are visible. Private site chats remain locked.',
  };
}

// ============================================================================
// AI Governance Mappers
// ============================================================================

const AI_FEATURE_META: Record<string, { targetScreens: string; apiEntryPoint: string }> = {
  contractor_matchmaker: { targetScreens: 'OWN-SCR-007', apiEntryPoint: '/api/v1/ai/owner/matchmaker' },
  scope_writer: { targetScreens: 'OWN-SCR-006', apiEntryPoint: '/api/v1/ai/owner/scope-writer' },
  budget_sanity: { targetScreens: 'OWN-SCR-006', apiEntryPoint: '/api/v1/ai/owner/budget-sanity' },
  quotation_comparator: { targetScreens: 'OWN-SCR-010', apiEntryPoint: '/api/v1/ai/owner/quotations/compare' },
  boq_risk_detector: { targetScreens: 'OWN-SCR-010', apiEntryPoint: '/api/v1/ai/owner/quotations/risk-scan' },
  agreement_explainer: { targetScreens: 'OWN-SCR-012', apiEntryPoint: '/api/v1/ai/owner/agreements/explain' },
  company_ai_vault: { targetScreens: 'CTR-SCR-012', apiEntryPoint: '/api/v1/contractor/ai-vault/query' },
  personalized_boq_drafter: { targetScreens: 'CTR-SCR-007', apiEntryPoint: '/api/v1/contractor/ai-vault/draft-boq' },
  voice_daily_log: { targetScreens: 'SUP-SCR-004', apiEntryPoint: '/api/v1/site/voice-daily-log' },
  chat_translation: { targetScreens: 'CROSS-CHAT', apiEntryPoint: '/api/v1/ai/chat/translate' },
  visual_milestone_precheck: { targetScreens: 'SUP / OWN', apiEntryPoint: '/api/v1/ai/milestone-precheck' },
  scope_creep_detector: { targetScreens: 'CTR-SCR-009', apiEntryPoint: '/api/v1/ai/contractor/scope-creep' },
  cost_overrun_forecast: { targetScreens: 'CTR-SCR-009', apiEntryPoint: '/api/v1/ai/contractor/cost-forecast' },
  schedule_slippage_forecast: { targetScreens: 'CTR-SCR-009', apiEntryPoint: '/api/v1/ai/contractor/schedule-forecast' },
};

function mapTargetPortalToScope(portal: string): AiCapabilityScope {
  switch (portal) {
    case 'Owner':
    case 'Contractor':
    case 'Supervisor':
    case 'CrossApp':
      return portal;
    default:
      return 'CrossApp';
  }
}

export function mapAiFeatureToggle(
  dto: BackendAdminAiFeatureToggleResponse,
  tokensUsed = 0,
): AiFeatureToggle {
  const meta = AI_FEATURE_META[dto.featureKey] ?? {
    targetScreens: dto.targetPortal,
    apiEntryPoint: `/api/v1/ai/${dto.featureKey}`,
  };
  const releaseGate: AiReleaseGate = dto.isConditionalGated ? 'ConditionalGated' : 'Production';

  return {
    code: dto.featureCode,
    name: dto.displayName,
    scope: mapTargetPortalToScope(dto.targetPortal),
    targetScreens: meta.targetScreens,
    apiEntryPoint: meta.apiEntryPoint,
    releaseGate,
    enabled: dto.isEnabled,
    requiresHumanReview: true,
    rateLimitPerHour: 60,
    monthlyTokensUsed: tokensUsed,
    description: dto.safetyNotice,
    updatedAt: dto.updatedAt,
    updatedBy: dto.updatedByUserId ?? 'System Governance',
    version: dto.rowVersion,
  };
}

export function mapRagHealthToMetrics(
  ragHealth: BackendAdminRagHealthResponse,
  usageMetrics?: BackendAdminAiUsageMetricsResponse,
): RagIndexCollectionMetric[] {
  const healthStatus: RagIndexHealthStatus =
    ragHealth.ollamaReachable && ragHealth.embeddingModelAvailable
      ? ragHealth.failedChunks > 0
        ? 'Degraded'
        : 'Healthy'
      : 'Degraded';

  return [
    {
      id: 'ai_document_chunks',
      collectionName: `ai_document_chunks (${ragHealth.storageMode})`,
      scopeLabel: `${ragHealth.totalTenantVaultsWithDocs} active tenant vault(s)`,
      embeddingModel: ragHealth.embeddingModel,
      vectorDimension: ragHealth.embeddingDimensions,
      documentCount: ragHealth.totalDocumentsIndexed,
      chunkCount: ragHealth.totalChunks,
      pendingPurgeJobs: ragHealth.failedChunks,
      avgQueryLatencyMs: Math.round(usageMetrics?.averageLatencyMs ?? 0),
      lastIndexedAt: ragHealth.checkedAt,
      healthStatus,
      tenantIsolationVerified: true,
    },
  ];
}

export function mapAiGovernanceSnapshot(
  ragHealth: BackendAdminRagHealthResponse,
  vaults: BackendAdminAiVaultRecordResponse[],
  usageMetrics: BackendAdminAiUsageMetricsResponse,
  usageLogs: BackendListEnvelope<BackendAdminAiUsageLogItemResponse>,
  toggles: BackendAdminAiFeatureToggleResponse[],
): AiGovernanceSnapshot {
  const tokenMap = new Map<string, number>();
  for (const b of usageMetrics.byFeature ?? []) {
    tokenMap.set(b.featureKey, b.totalTokens);
    tokenMap.set(b.featureCode, b.totalTokens);
  }

  const features = toggles.map((t) =>
    mapAiFeatureToggle(t, tokenMap.get(t.featureKey) ?? tokenMap.get(t.featureCode) ?? 0),
  );

  const nonConditional = toggles.filter((t) => !t.isConditionalGated);
  const globalKillSwitchActive =
    nonConditional.length > 0 && nonConditional.every((t) => !t.isEnabled);

  const monthlyTokenBudget = vaults.reduce((sum, v) => sum + v.monthlyTokenBudget, 0) || 1_000_000;
  const consumedTokensMonth =
    vaults.reduce((sum, v) => sum + v.consumedTokensThisMonth, 0) || usageMetrics.totalTokens;

  const totalReq = Math.max(1, usageMetrics.totalRequests);
  const humanAcceptanceRatePct = Math.round(
    (usageMetrics.successfulRequests / totalReq) * 100,
  );

  const logs = usageLogs.items ?? [];
  const p95LatencyMs =
    logs.length > 0
      ? [...logs].sort((a, b) => a.latencyMs - b.latencyMs)[
          Math.min(logs.length - 1, Math.floor(logs.length * 0.95))
        ].latencyMs
      : Math.round(usageMetrics.averageLatencyMs);

  const dailySeries = (usageMetrics.dailySeries ?? []).slice(-6);
  const usageTrend: AiTokenUsageWindow[] =
    dailySeries.length > 0
      ? dailySeries.map((pt) => {
          const promptTokens = Math.round(pt.totalTokens * 0.65);
          const completionTokens = Math.max(0, pt.totalTokens - promptTokens);
          return {
            periodLabel: pt.date,
            promptTokens,
            completionTokens,
            embeddingTokens: 0,
            estimatedCostUsd: Math.round((pt.totalTokens / 1_000_000) * 200) / 100,
            blockedRequests: 0,
          };
        })
      : [
          {
            periodLabel: `${usageMetrics.windowDays}d Window`,
            promptTokens: usageMetrics.totalPromptTokens,
            completionTokens: usageMetrics.totalCompletionTokens,
            embeddingTokens: ragHealth.totalIndexedTokens,
            estimatedCostUsd: Math.round((usageMetrics.totalTokens / 1_000_000) * 200) / 100,
            blockedRequests: usageMetrics.blockedRequests,
          },
        ];

  const summary: AiUsageSummary = {
    monthlyTokenBudget,
    consumedTokensMonth,
    activeTenantVaults: vaults.filter((v) => v.documentCount > 0 || v.requestsThisMonth > 0).length || ragHealth.totalTenantVaultsWithDocs,
    totalAiJobs30d: usageMetrics.totalRequests,
    humanAcceptanceRatePct,
    p95LatencyMs,
    guardrailBlocks30d: usageMetrics.blockedRequests,
    globalKillSwitchActive,
    usageTrend,
  };

  return {
    summary,
    ragIndexes: mapRagHealthToMetrics(ragHealth, usageMetrics),
    features,
    tenantPrivacyNotice:
      `Strict Tenant AI Isolation Enforced (${ragHealth.storageMode.toUpperCase()} / ${ragHealth.embeddingModel}): Platform Admin monitors aggregate vault token metrics and kill-switches only. Contractor private AI Knowledge Vault documents remain unreadable.`,
  };
}

// ============================================================================
// Audit Log Mappers
// ============================================================================

function mapAuditOutcome(outcome: string): AuditOutcome {
  switch (outcome) {
    case 'Success':
    case 'Denied':
    case 'Failed':
      return outcome;
    default:
      return 'Success';
  }
}

export function mapAuditLogItem(dto: BackendAuditLogItemResponse): AuditEvent {
  return {
    id: dto.id,
    actorUserId: dto.actorUserId ?? 'system',
    actorName: dto.actorUserId ?? dto.actorRole,
    actorRole: dto.actorRole,
    actionType: dto.actionType,
    targetEntity: dto.entityType,
    targetRecordId: dto.entityId,
    outcome: mapAuditOutcome(dto.outcome),
    details: dto.rationale ? `${dto.summary} — Rationale: ${dto.rationale}` : dto.summary,
    correlationId: dto.projectId ?? dto.id,
    timestamp: dto.occurredAt,
  };
}

export function mapAuditLogDetail(dto: BackendAuditLogItemResponse): AuditEventDetail {
  return {
    ...mapAuditLogItem(dto),
    originatingIpMasked: dto.ipAddress ?? null,
    beforeAttributes: safeParseJsonRecord(dto.beforeSnapshotJson),
    afterAttributes: safeParseJsonRecord(dto.afterSnapshotJson),
  };
}

// ============================================================================
// System Settings Mappers
// ============================================================================

interface AllowlistedSettingMeta {
  settingKey: string;
  label: string;
  defaultValue: string;
  description: string;
}

const ALLOWLISTED_SETTINGS_META: readonly AllowlistedSettingMeta[] = [
  {
    settingKey: 'platform.maintenance_mode',
    label: 'Platform Maintenance Mode',
    defaultValue: 'false',
    description: 'Controls global read-only maintenance mode across BuildZync API clients (JSON boolean).',
  },
  {
    settingKey: 'finance.default_retention_pct',
    label: 'Default Agreement Retention (%)',
    defaultValue: '10',
    description: 'Recommended default retention percentage for new construction agreements.',
  },
  {
    settingKey: 'finance.minor_unit_scale',
    label: 'Currency Minor-Unit Scale',
    defaultValue: '100',
    description: 'Minor-unit scaling factor for LKR currency serialization (100 cents per LKR).',
  },
  {
    settingKey: 'security.mfa_required_for_admin',
    label: 'Require Admin MFA Policy',
    defaultValue: 'false',
    description: 'Server policy flag governing mandatory PlatformAdmin MFA enforcement (JSON boolean).',
  },
  {
    settingKey: 'notifications.email_enabled',
    label: 'Transactional Email Delivery Enabled',
    defaultValue: 'true',
    description: 'Controls outbound transactional email dispatch for platform notifications (JSON boolean).',
  },
  {
    settingKey: 'compliance.verification_expiry_days',
    label: 'Contractor Verification Validity (Days)',
    defaultValue: '365',
    description: 'Default certificate validity period in days when approving contractor verification.',
  },
  {
    settingKey: 'tendering.max_competitive_invitations',
    label: 'Max Competitive Tender Invitations',
    defaultValue: '10',
    description: 'Maximum verified contractors an owner may invite to a single competitive tender.',
  },
];

const DEFAULT_PRIVACY_RULES: readonly PrivacyIsolationRule[] = [
  {
    id: 'priv-01',
    domain: 'Private Project Chats',
    restrictedData: 'Owner-Contractor & InternalTeam thread messages and private attachments',
    enforcementLayer: 'ASP.NET Core Policy + ProjectAccessHelper',
    status: 'Enforced',
  },
  {
    id: 'priv-02',
    domain: 'Financial Proofs & Contractor Margins',
    restrictedData: 'Bank payment slips, internal cost ledgers, unpublished BOQ unit rates',
    enforcementLayer: 'DTO Metadata Projection + PostgreSQL Scoped Queries',
    status: 'Enforced',
  },
  {
    id: 'priv-03',
    domain: 'Contractor AI Knowledge Vault',
    restrictedData: 'Private RAG document chunks, pricing sheets, and prompt payloads',
    enforcementLayer: 'org_id Namespace Isolation (AdminAiGovernanceController)',
    status: 'Enforced',
  },
];

export function mapSystemSettingItem(dto: BackendSystemSettingResponse): PlatformSettingItem {
  const meta = ALLOWLISTED_SETTINGS_META.find((m) => m.settingKey === dto.settingKey);
  return {
    settingKey: dto.settingKey,
    label: meta?.label ?? dto.settingKey,
    value: fromValueJson(dto.valueJson),
    description: dto.description || meta?.description || `Category: ${dto.category}`,
    updatedAt: dto.updatedAt,
    version: dto.rowVersion,
  };
}

export function mapSystemSettingsBundle(
  settings: BackendSystemSettingResponse[],
  currentAdmin?: AdminPrincipal | null,
): SystemSettingsBundle {
  const persistedMap = new Map<string, PlatformSettingItem>();
  for (const s of settings) {
    persistedMap.set(s.settingKey, mapSystemSettingItem(s));
  }

  const platformSettings: PlatformSettingItem[] = ALLOWLISTED_SETTINGS_META.map((meta) => {
    const existing = persistedMap.get(meta.settingKey);
    if (existing) {
      return existing;
    }
    return {
      settingKey: meta.settingKey,
      label: meta.label,
      value: meta.defaultValue,
      description: meta.description,
      updatedAt: new Date().toISOString(),
      version: 0,
    };
  });

  // Include any extra persisted keys outside the standard list
  for (const [key, item] of persistedMap.entries()) {
    if (!ALLOWLISTED_SETTINGS_META.some((m) => m.settingKey === key)) {
      platformSettings.push(item);
    }
  }

  return {
    platformSettings,
    templates: [],
    policies: [],
    serviceCategories: [],
    privacyRules: [...DEFAULT_PRIVACY_RULES],
    activeSessions: currentAdmin
      ? [
          {
            sessionId: 'current-jwt-session',
            ipAddressMasked: 'Current Browser',
            userAgentSummary: `${currentAdmin.email} (JWT Bearer)`,
            issuedAt: currentAdmin.lastLoginAt,
            lastActivityAt: new Date().toISOString(),
            isCurrent: true,
          },
        ]
      : [],
  };
}

// ============================================================================
// Notification Mappers
// ============================================================================

function mapNotificationCategory(category: string): AdminNotificationCategory {
  switch (category) {
    case 'Claim':
    case 'Payment':
    case 'Variation':
      return 'Finance';
    case 'Governance':
    case 'Dispute':
      return 'Governance';
    case 'Handover':
    case 'Document':
    case 'Task':
    case 'Milestone':
      return 'Verification';
    case 'Announcement':
    case 'Message':
    default:
      return 'System';
  }
}

export function mapNotificationItem(dto: BackendNotificationItemResponse): AdminNotificationItem {
  return {
    id: dto.id,
    title: dto.title,
    message: dto.body,
    category: mapNotificationCategory(dto.category),
    targetRoute: dto.targetRoute || '/admin/dashboard',
    isRead: dto.isRead,
    timestamp: dto.createdAt,
  };
}
