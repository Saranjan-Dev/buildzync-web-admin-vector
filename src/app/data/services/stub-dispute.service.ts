import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { DisputeService } from '../../core/services/dispute.service';
import {
  ApiErrorEnvelope,
  DisputeCaseDetail,
  DisputeCaseSummary,
  DisputeQueueQuery,
  DisputeRulingCommand,
  DisputeStatus,
  DisputeStatusUpdateCommand,
  ListEnvelope,
} from '../models';

const PRIVACY_DISPUTE_NOTICE =
  'Governance Adjudication Boundary: Admin reviews only formally published/escalated claims, versioned variation packages, and handover manifests. Private site chat logs, internal profit margins, and unauthenticated drafts remain inaccessible. Rulings record governance outcomes only and never execute online fund transfers.';

const INITIAL_DISPUTES: DisputeCaseDetail[] = [
  {
    id: 'dsp-901',
    caseRef: 'DSP-2026-0041',
    projectId: 'prj-1002',
    projectRef: 'BZ-PRJ-2026-0158',
    projectTitle: 'Peradeniya Boutique Annex',
    district: 'Kandy',
    category: 'Variation',
    severity: 'Critical',
    status: 'Escalated',
    raisedByRole: 'ProjectOwner',
    ownerAlias: 'Owner #OWN-4892',
    contractorOrgName: 'Kandy Heritage Constructions (Pvt) Ltd',
    disputedAmountLkr: 1480000,
    summary:
      'Contested retaining wall footing depth variation (VAR-04 v2): Owner disputes unapproved rock excavation surcharge.',
    escalatedAt: '2026-12-03T09:15:00Z',
    slaDueAt: '2026-12-07T17:00:00Z',
    version: 2,
    formalStatement:
      'Contractor submitted variation VAR-04 v2 claiming LKR 1,480,000 for unforeseen bedrock excavation. Owner asserts baseline soil test report already indicated rock strata at 1.8m and no prior written consent was captured before pouring.',
    respondentReply:
      'Kandy Heritage states localized granite shelf exceeded soil bore assumption by 1.4m; structural engineer site memo attached as published variation revision v2.',
    evidence: [
      {
        id: 'ev-901-1',
        title: 'Variation Request VAR-04 (Version 2) — Assessed BOQ Delta',
        artifactType: 'VariationRevision',
        submittedByRole: 'ContractorPM',
        submittedAt: '2026-12-01T14:10:00Z',
        versionTag: 'v2.0',
        sha256Short: '8f3c...a91d',
        sizeLabel: '412 KB PDF',
        previewSummary:
          'Itemized rock-breaker hire (48 hrs) and lean concrete levelling delta totaling LKR 1,480,000.',
      },
      {
        id: 'ev-901-2',
        title: 'Owner Pre-Pour Objection Notice & Baseline Soil Extract',
        artifactType: 'FormalNotice',
        submittedByRole: 'ProjectOwner',
        submittedAt: '2026-12-03T09:12:00Z',
        versionTag: 'v1.0',
        sha256Short: '19b4...7e20',
        sizeLabel: '1.1 MB PDF',
        previewSummary:
          'Geotechnical bore log BH-02 showing fractured gneiss at 1.9m depth signed at tender baseline.',
      },
    ],
    timeline: [
      {
        id: 'tl-901-1',
        timestamp: '2026-12-03T09:15:00Z',
        actorName: 'Owner #OWN-4892',
        actorRole: 'ProjectOwner',
        action: 'Escalated Variation Dispute',
        note: 'Flagged VAR-04 v2 under Agreement Clause 14.2 (Pre-work variation consent).',
      },
      {
        id: 'tl-901-2',
        timestamp: '2026-12-04T10:30:00Z',
        actorName: 'Kandy Heritage PM',
        actorRole: 'ContractorPM',
        action: 'Submitted Respondent Evidence',
        note: 'Uploaded Site Engineer rock-profile measurement log.',
      },
    ],
    ruling: null,
    privacyNotice: PRIVACY_DISPUTE_NOTICE,
  },
  {
    id: 'dsp-902',
    caseRef: 'DSP-2026-0039',
    projectId: 'prj-1003',
    projectRef: 'BZ-PRJ-2026-0165',
    projectTitle: 'Unawatuna Eco-Pavilion Roof & Solar',
    district: 'Galle',
    category: 'Claim',
    severity: 'High',
    status: 'UnderReview',
    raisedByRole: 'ContractorPM',
    ownerAlias: 'Owner #OWN-5104',
    contractorOrgName: 'Southern Coast Infra Works (Pvt) Ltd',
    disputedAmountLkr: 925000,
    summary:
      'Milestone M3 progress claim verification stalled after firm appeal; Owner contests external bank receipt reconciliation.',
    escalatedAt: '2026-11-30T11:40:00Z',
    slaDueAt: '2026-12-06T17:00:00Z',
    version: 3,
    formalStatement:
      'Contractor claims Milestone M3 solar inverter delivery was 100% accepted prior to account review and Owner has withheld external settlement confirmation for 14 days.',
    respondentReply:
      'Owner indicates external bank transfer ref #BOC-88412 was attested for partial advance and awaits inverter warranty serial manifest.',
    evidence: [
      {
        id: 'ev-902-1',
        title: 'Published Claim #CLM-019 Breakdown & Milestone Acceptance Snapshot',
        artifactType: 'PublishedClaim',
        submittedByRole: 'ContractorPM',
        submittedAt: '2026-11-28T16:00:00Z',
        versionTag: 'v1.2',
        sha256Short: '44d1...c03f',
        sizeLabel: '285 KB PDF',
        previewSummary:
          'Claim amount LKR 925,000 linked to Milestone M3 (100% Owner-accepted tasks recorded 24 Nov 2026).',
      },
      {
        id: 'ev-902-2',
        title: 'Published Inverter Serial & Commissioning Manifest',
        artifactType: 'PhotoManifest',
        submittedByRole: 'ContractorPM',
        submittedAt: '2026-12-01T08:45:00Z',
        versionTag: 'v1.0',
        sha256Short: 'c209...51aa',
        sizeLabel: '640 KB ZIP',
        previewSummary: 'Stamped commissioning sheet and equipment serial tags (4 units).',
      },
    ],
    timeline: [
      {
        id: 'tl-902-1',
        timestamp: '2026-11-30T11:40:00Z',
        actorName: 'Southern Coast Infra PM',
        actorRole: 'ContractorPM',
        action: 'Escalated Payment Reconciliation Dispute',
        note: 'Requested administrative review of Milestone M3 external payment attestation.',
      },
      {
        id: 'tl-902-2',
        timestamp: '2026-12-02T14:20:00Z',
        actorName: 'Nadeesha Perera',
        actorRole: 'PlatformAdmin',
        action: 'Moved to UnderReview',
        note: 'Verified Milestone M3 task acceptance ledger; awaiting serial warranty confirmation.',
      },
    ],
    ruling: null,
    privacyNotice: PRIVACY_DISPUTE_NOTICE,
  },
  {
    id: 'dsp-903',
    caseRef: 'DSP-2026-0035',
    projectId: 'prj-1004',
    projectRef: 'BZ-PRJ-2026-0174',
    projectTitle: 'Negombo Coastal Villa Shell',
    district: 'Gampaha',
    category: 'Handover',
    severity: 'Medium',
    status: 'EvidenceRequested',
    raisedByRole: 'ProjectOwner',
    ownerAlias: 'Owner #OWN-3902',
    contractorOrgName: 'Ceylon Apex Civil Engineering (Pvt) Ltd',
    disputedAmountLkr: null,
    summary:
      'Digital Handover Package v3 returned twice: Owner reports missing MEP as-built wiring schematic and termite warranty certificate.',
    escalatedAt: '2026-11-27T15:05:00Z',
    slaDueAt: '2026-12-08T17:00:00Z',
    version: 4,
    formalStatement:
      'Owner requests governance intervention after two consecutive handover returns due to incomplete warranty packet and unindexed DB board schematics.',
    respondentReply:
      'Ceylon Apex confirms MEP subcontractor finalized updated CAD schematic on 02 Dec and will attach version v4.',
    evidence: [
      {
        id: 'ev-903-1',
        title: 'Digital Handover Package v3 Return Manifest',
        artifactType: 'HandoverPackage',
        submittedByRole: 'ProjectOwner',
        submittedAt: '2026-11-27T15:02:00Z',
        versionTag: 'v3.0',
        sha256Short: '7a08...b412',
        sizeLabel: '1.8 MB PDF',
        previewSummary:
          'Checklist items #11 (MEP As-Built) and #14 (10-yr Anti-Termite Warranty) flagged incomplete.',
      },
    ],
    timeline: [
      {
        id: 'tl-903-1',
        timestamp: '2026-11-27T15:05:00Z',
        actorName: 'Owner #OWN-3902',
        actorRole: 'ProjectOwner',
        action: 'Escalated Handover Return',
        note: 'Handover Package v3 returned twice for missing mandatory closeout records.',
      },
      {
        id: 'tl-903-2',
        timestamp: '2026-11-29T10:15:00Z',
        actorName: 'Nadeesha Perera',
        actorRole: 'PlatformAdmin',
        action: 'Requested Additional Evidence',
        note: 'Directed Contractor PM to upload signed anti-termite warranty & MEP schematic manifest.',
      },
    ],
    ruling: null,
    privacyNotice: PRIVACY_DISPUTE_NOTICE,
  },
  {
    id: 'dsp-904',
    caseRef: 'DSP-2026-0028',
    projectId: 'prj-1007',
    projectRef: 'BZ-PRJ-2026-0194',
    projectTitle: 'Battaramulla Courtyard Renovation',
    district: 'Colombo',
    category: 'Handover',
    severity: 'Medium',
    status: 'Resolved',
    raisedByRole: 'ContractorPM',
    ownerAlias: 'Owner #OWN-2811',
    contractorOrgName: 'Ceylon Apex Civil Engineering (Pvt) Ltd',
    disputedAmountLkr: 340000,
    summary:
      'Retention release schedule clarification on final snag rectification completion.',
    escalatedAt: '2026-11-10T08:20:00Z',
    slaDueAt: '2026-11-15T17:00:00Z',
    version: 5,
    formalStatement:
      'All 14 snag items were marked Owner-accepted on 08 Nov; contractor requested formal closeout record confirmation.',
    respondentReply: 'Owner confirmed final snag sign-off and acknowledged Handover v2.',
    evidence: [
      {
        id: 'ev-904-1',
        title: 'Handover Package v2 Owner Acknowledgement Receipt',
        artifactType: 'HandoverPackage',
        submittedByRole: 'ProjectOwner',
        submittedAt: '2026-11-12T10:00:00Z',
        versionTag: 'v2.0',
        sha256Short: '91e3...448f',
        sizeLabel: '520 KB PDF',
        previewSummary: 'Signed digital acknowledgement of Handover Package v2.',
      },
    ],
    timeline: [
      {
        id: 'tl-904-1',
        timestamp: '2026-11-10T08:20:00Z',
        actorName: 'Ceylon Apex PM',
        actorRole: 'ContractorPM',
        action: 'Opened Closeout Escalation',
        note: 'Requested verification of completed snag checklist.',
      },
      {
        id: 'tl-904-2',
        timestamp: '2026-11-13T15:45:00Z',
        actorName: 'Nadeesha Perera',
        actorRole: 'PlatformAdmin',
        action: 'Issued Governance Ruling (UpholdContractor)',
        note: 'Confirmed 100% task acceptance and Handover v2 acknowledgement; directed off-platform retention settlement per contract clause.',
      },
    ],
    ruling: {
      disposition: 'UpholdContractor',
      policyRef: 'POL-HND-03',
      directiveSummary:
        'Confirm Handover Package v2 closeout compliance; parties to settle retention externally.',
      rationale:
        'Audit verified all milestone tasks and handover checklist items were Owner-accepted on 12 Nov 2026. BuildZync records closeout compliance without executing online funds transfer.',
      ruledByAdmin: 'Nadeesha Perera',
      ruledAt: '2026-11-13T15:45:00Z',
    },
    privacyNotice: PRIVACY_DISPUTE_NOTICE,
  },
];

/**
 * Temporary swappable stub implementation of DisputeService.
 */
@Injectable()
export class StubDisputeService extends DisputeService {
  private readonly authService = inject(AdminAuthService);
  private disputes: DisputeCaseDetail[] = structuredClone(INITIAL_DISPUTES);

  override getDisputes(query?: DisputeQueueQuery): Observable<ListEnvelope<DisputeCaseSummary>> {
    const search = query?.search?.trim().toLowerCase() ?? '';
    const category = query?.category ?? 'ALL';
    const status = query?.status ?? 'ALL';
    const severity = query?.severity ?? 'ALL';
    const page = Math.max(1, query?.page ?? 1);
    const pageSize = Math.max(1, query?.pageSize ?? 20);

    const filtered = this.disputes.filter((item) => {
      if (category !== 'ALL' && item.category !== category) {
        return false;
      }
      if (status !== 'ALL' && item.status !== status) {
        return false;
      }
      if (severity !== 'ALL' && item.severity !== severity) {
        return false;
      }
      if (!search) {
        return true;
      }
      return (
        item.caseRef.toLowerCase().includes(search) ||
        item.projectRef.toLowerCase().includes(search) ||
        item.projectTitle.toLowerCase().includes(search) ||
        item.contractorOrgName.toLowerCase().includes(search) ||
        item.summary.toLowerCase().includes(search)
      );
    });

    const start = (page - 1) * pageSize;
    const summaries: DisputeCaseSummary[] = filtered.slice(start, start + pageSize).map((d) => ({
      id: d.id,
      caseRef: d.caseRef,
      projectId: d.projectId,
      projectRef: d.projectRef,
      projectTitle: d.projectTitle,
      district: d.district,
      category: d.category,
      severity: d.severity,
      status: d.status,
      raisedByRole: d.raisedByRole,
      ownerAlias: d.ownerAlias,
      contractorOrgName: d.contractorOrgName,
      disputedAmountLkr: d.disputedAmountLkr,
      summary: d.summary,
      escalatedAt: d.escalatedAt,
      slaDueAt: d.slaDueAt,
      version: d.version,
    }));

    return of({
      items: summaries,
      totalCount: filtered.length,
      page,
      pageSize,
    }).pipe(delay(150));
  }

  override getOpenDisputesCount(): Observable<number> {
    const count = this.disputes.filter(
      (d) => d.status === 'Escalated' || d.status === 'UnderReview' || d.status === 'EvidenceRequested',
    ).length;
    return of(count).pipe(delay(80));
  }

  override getDisputeById(disputeId: string): Observable<DisputeCaseDetail> {
    const found = this.disputes.find((d) => d.id === disputeId);
    if (!found) {
      return this.failWith({
        status: 404,
        code: 'DISPUTE_NOT_FOUND',
        message: `Dispute case ${disputeId} was not found.`,
      });
    }
    return of(structuredClone(found)).pipe(delay(130));
  }

  override updateStatus(
    disputeId: string,
    command: DisputeStatusUpdateCommand,
  ): Observable<DisputeCaseDetail> {
    const index = this.disputes.findIndex((d) => d.id === disputeId);
    if (index === -1) {
      return this.failWith({
        status: 404,
        code: 'DISPUTE_NOT_FOUND',
        message: `Dispute case ${disputeId} was not found.`,
      });
    }

    const existing = this.disputes[index];
    if (existing.version !== command.expectedVersion) {
      return this.failWith({
        status: 409,
        code: 'VERSION_CONFLICT',
        message: 'Dispute record was updated by another administrator. Refresh and retry.',
      });
    }

    const adminName = this.authService.currentAdmin()?.fullName ?? 'Platform Admin';
    const now = new Date().toISOString();
    const updated: DisputeCaseDetail = {
      ...existing,
      status: command.nextStatus,
      version: existing.version + 1,
      timeline: [
        ...existing.timeline,
        {
          id: `tl-${Date.now()}`,
          timestamp: now,
          actorName: adminName,
          actorRole: 'PlatformAdmin',
          action: `Transitioned to ${command.nextStatus}`,
          note: command.note.trim(),
        },
      ],
    };

    this.disputes[index] = updated;
    return of(structuredClone(updated)).pipe(delay(180));
  }

  override submitRuling(
    disputeId: string,
    command: DisputeRulingCommand,
  ): Observable<DisputeCaseDetail> {
    const index = this.disputes.findIndex((d) => d.id === disputeId);
    if (index === -1) {
      return this.failWith({
        status: 404,
        code: 'DISPUTE_NOT_FOUND',
        message: `Dispute case ${disputeId} was not found.`,
      });
    }

    const existing = this.disputes[index];
    if (existing.version !== command.expectedVersion) {
      return this.failWith({
        status: 409,
        code: 'VERSION_CONFLICT',
        message: 'Dispute case version mismatch. Refresh before issuing ruling.',
      });
    }

    const adminName = this.authService.currentAdmin()?.fullName ?? 'Platform Admin';
    const now = new Date().toISOString();
    const nextStatus: DisputeStatus =
      command.disposition === 'DismissEscalation' ? 'Dismissed' : 'Resolved';

    const updated: DisputeCaseDetail = {
      ...existing,
      status: nextStatus,
      version: existing.version + 1,
      ruling: {
        disposition: command.disposition,
        policyRef: command.policyRef.trim(),
        directiveSummary: command.directiveSummary.trim(),
        rationale: command.rationale.trim(),
        ruledByAdmin: adminName,
        ruledAt: now,
      },
      timeline: [
        ...existing.timeline,
        {
          id: `tl-${Date.now()}`,
          timestamp: now,
          actorName: adminName,
          actorRole: 'PlatformAdmin',
          action: `Issued Governance Ruling (${command.disposition})`,
          note: `${command.policyRef.trim()} — ${command.directiveSummary.trim()}`,
        },
      ],
    };

    this.disputes[index] = updated;
    return of(structuredClone(updated)).pipe(delay(220));
  }

  private failWith(error: ApiErrorEnvelope): Observable<never> {
    return throwError(() => error);
  }
}
