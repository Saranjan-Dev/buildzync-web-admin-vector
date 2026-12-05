import { BusinessVerificationState, UserAccountState } from './admin-enums.model';

export interface VerificationEvidenceFile {
  assetId: string;
  docType: string;
  fileName: string;
  sizeLabel: string;
  mimeType?: string;
  uploadedBy?: string;
  documentNumber?: string;
  issuedDate?: string;
  expiryDate?: string | null;
  previewUrl?: string | null;
  summaryLines?: string[];
}

export interface VerificationEvidenceVersion {
  version: number;
  uploadedAt: string;
  files: VerificationEvidenceFile[];
}

export interface VerificationChecklistItem {
  code: string;
  label: string;
  checked: boolean;
  notes: string;
}

export interface VerificationDecisionRecord {
  id: string;
  evidenceVersion: number;
  decision: BusinessVerificationState;
  verifiedScope: string;
  expiresAt: string | null;
  reason: string;
  adminName: string;
  timestamp: string;
}

/**
 * Contractor BRN/CIDA verification submission (ADM-SCR-006).
 * Keeps accountStateSnapshot strictly separated from verificationState.
 */
export interface VerificationSubmission {
  id: string;
  orgId: string;
  companyName: string;
  tradingName: string;
  district: string;
  headOfficeAddress: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  applicantUserId: string;
  yearsInBusiness: number;
  businessRegNo: string;
  cidaGrade: string;
  accountStateSnapshot: UserAccountState;
  verificationState: BusinessVerificationState;
  verifiedScope?: string | null;
  expiresAt?: string | null;
  currentEvidenceVersion: number;
  evidenceHistory: VerificationEvidenceVersion[];
  checklist: VerificationChecklistItem[];
  decisionHistory: VerificationDecisionRecord[];
  appealStatement?: string;
  submittedAt: string;
  version: number;
}

export interface VerificationQueueQuery {
  search?: string;
  verificationState?: BusinessVerificationState | 'ALL';
  accountState?: UserAccountState | 'ALL';
  cidaGrade?: string | 'ALL';
  page?: number;
  pageSize?: number;
}

export interface ContractorSuspensionCommand {
  policyRef: string;
  reason: string;
  expectedVersion: number;
}

export type VerificationStatusCounts = Record<BusinessVerificationState, number>;

/**
 * POST /v1/admin/verification-submissions/{submissionId}/decision (GAP-ADM-04/05/06).
 */
export interface VerificationDecisionCommand {
  decision: Extract<
    BusinessVerificationState,
    'Verified' | 'Needs Information' | 'Rejected' | 'Revoked'
  >;
  verifiedScope?: string;
  expiresAt?: string | null;
  reason: string;
  checklist: VerificationChecklistItem[];
  expectedVersion: number;
}
