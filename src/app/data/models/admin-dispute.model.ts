import {
  DisputeCategory,
  DisputeRulingDisposition,
  DisputeSeverity,
  DisputeStatus,
} from './admin-enums.model';

export interface DisputeEvidenceItem {
  id: string;
  title: string;
  artifactType:
    | 'PublishedClaim'
    | 'VariationRevision'
    | 'HandoverPackage'
    | 'FormalNotice'
    | 'PhotoManifest';
  submittedByRole: 'ProjectOwner' | 'ContractorPM';
  submittedAt: string;
  versionTag: string;
  sha256Short: string;
  sizeLabel: string;
  previewSummary: string;
}

export interface DisputeTimelineEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  action: string;
  note: string;
}

export interface DisputeRulingRecord {
  disposition: DisputeRulingDisposition;
  policyRef: string;
  rationale: string;
  ruledByAdmin: string;
  ruledAt: string;
  directiveSummary: string;
}

export interface DisputeCaseSummary {
  id: string;
  caseRef: string;
  projectId: string;
  projectRef: string;
  projectTitle: string;
  district: string;
  category: DisputeCategory;
  severity: DisputeSeverity;
  status: DisputeStatus;
  raisedByRole: 'ProjectOwner' | 'ContractorPM';
  ownerAlias: string;
  contractorOrgName: string;
  disputedAmountLkr: number | null;
  summary: string;
  escalatedAt: string;
  slaDueAt: string;
  version: number;
}

export interface DisputeCaseDetail extends DisputeCaseSummary {
  formalStatement: string;
  respondentReply: string | null;
  evidence: DisputeEvidenceItem[];
  timeline: DisputeTimelineEntry[];
  ruling: DisputeRulingRecord | null;
  privacyNotice: string;
}

export interface DisputeQueueQuery {
  search?: string;
  category?: DisputeCategory | 'ALL';
  status?: DisputeStatus | 'ALL';
  severity?: DisputeSeverity | 'ALL';
  page?: number;
  pageSize?: number;
}

export interface DisputeRulingCommand {
  disposition: DisputeRulingDisposition;
  policyRef: string;
  directiveSummary: string;
  rationale: string;
  expectedVersion: number;
}

export interface DisputeStatusUpdateCommand {
  nextStatus: 'UnderReview' | 'EvidenceRequested' | 'Closed';
  note: string;
  expectedVersion: number;
}
