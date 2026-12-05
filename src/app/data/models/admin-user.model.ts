import {
  BusinessVerificationState,
  LocaleCode,
  SystemRole,
  UserAccountState,
} from './admin-enums.model';

/**
 * Platform user directory projection (GET /v1/admin/users).
 * Never exposes password hashes, temporary credentials, or private project data.
 */
export interface AdminUserAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  accountCategory: SystemRole;
  accountState: UserAccountState;
  organisationId: string | null;
  organisationName: string | null;
  registeredAt: string;
  lastLoginAt: string;
  mfaEnabled: boolean;
  tokenVersion: number;
  preferredLocale: LocaleCode;
  avatarUrl: string | null;
  activeSessionCount: number;
  failedLoginAttempts: number;
  titleLabel: string;
  version?: number;
}

/**
 * Legal organisation summary visible to Platform Admin (GET /v1/admin/organisations).
 * Verification state is strictly separated from member UserAccountState.
 */
export interface AdminOrganisationSummary {
  id: string;
  legalName: string;
  tradingName: string;
  businessRegNo: string;
  cidaGrade: string;
  locationSummary: string;
  serviceDistricts: string[];
  serviceCategories: string[];
  verificationState: BusinessVerificationState;
  verifiedScopeLabel: string;
  verificationExpiresAt: string | null;
}

export interface AccountRestrictionRecord {
  id: string;
  targetUserId: string;
  targetUserName: string;
  action: 'Restrict' | 'Reactivate';
  previousState: UserAccountState;
  newState: UserAccountState;
  reason: string;
  policyReference?: string;
  actingAdminName: string;
  timestamp: string;
}

export interface AdminUserRestrictRequest {
  action: 'Suspend' | 'ForceLogout' | 'ResetMfa';
  rationale: string;
  policyReference: string;
  expectedVersion?: number;
}

export interface AdminUserReactivateRequest {
  rationale: string;
  expectedVersion?: number;
}

export interface AdminUserDirectoryQuery {
  search?: string;
  role?: SystemRole | 'ALL';
  accountState?: UserAccountState | 'ALL';
  page?: number;
  pageSize?: number;
}

export interface AdminUserLinkedProject {
  projectId: string;
  referenceCode: string;
  title: string;
  status: string;
  district: string;
}

export interface AdminUserDetail extends AdminUserAccount {
  linkedProjects: AdminUserLinkedProject[];
  restrictionHistory: AccountRestrictionRecord[];
  organisationSummary: AdminOrganisationSummary | null;
}
