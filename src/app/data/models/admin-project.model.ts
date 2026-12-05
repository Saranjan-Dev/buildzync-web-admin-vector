import { ProjectComplianceStatus, ProjectStatus } from './admin-enums.model';

/**
 * Privacy-safe project metadata projection for Platform Admin (ADM-SCR-005, GAP-ADM-13).
 * Explicitly omits contract sums, physical/financial progress percentages, full street
 * addresses, private Owner contact info, contractor margins, BOQ rates, private chats,
 * bank proof, and unpublished field evidence.
 */
export interface AdminProjectMetadata {
  id: string;
  referenceCode: string;
  title: string;
  district: string;
  serviceCategory: string;
  status: ProjectStatus;
  complianceStatus: ProjectComplianceStatus;
  ownerDisplayAlias: string;
  awardedOrganisationId: string | null;
  awardedOrganisationName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProjectParticipantSummary {
  organisationId: string | null;
  displayLabel: string;
  roleLabel: 'ProjectOwner' | 'ContractorOrganisation';
  verificationSnapshot?: string;
}

export interface AdminProjectStatusHistoryItem {
  id: string;
  fromStatus: ProjectStatus | null;
  toStatus: ProjectStatus;
  changedAt: string;
  actorRoleLabel: string;
}

/**
 * GET /v1/admin/projects/{projectId} — strictly privacy-limited detail projection.
 */
export interface AdminProjectDetailMetadata extends AdminProjectMetadata {
  participants: AdminProjectParticipantSummary[];
  statusHistory: AdminProjectStatusHistoryItem[];
  privacyRedactionNotice: string;
}

export interface AdminProjectQuery {
  search?: string;
  status?: ProjectStatus | 'ALL';
  district?: string | 'ALL';
  complianceStatus?: ProjectComplianceStatus | 'ALL';
  page?: number;
  pageSize?: number;
}

export type AdminProjectStatusCounts = Record<string, number>;
