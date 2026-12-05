import { Injectable } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { ProjectGovernanceService } from '../../core/services/project-governance.service';
import {
  AdminProjectDetailMetadata,
  AdminProjectMetadata,
  AdminProjectQuery,
  AdminProjectStatusCounts,
  AdminProjectStatusHistoryItem,
  ApiErrorEnvelope,
  ListEnvelope,
} from '../models';

const PRIVACY_REDACTION_NOTICE =
  'Tenant Privacy Lock Enforced: Contract sums, BOQ line rates, contractor profit margins, Owner personal phone/email, exact street coordinates, bank payment proofs, private project chats, and unpublished site logs are strictly excluded from Platform Admin projections.';

const INITIAL_PROJECTS: AdminProjectMetadata[] = [
  {
    id: 'prj-1001',
    referenceCode: 'BZ-PRJ-2026-0142',
    title: 'Nawala Two-Storey Residence',
    district: 'Colombo',
    serviceCategory: 'Residential Villas',
    status: 'Active',
    complianceStatus: 'Compliant',
    ownerDisplayAlias: 'Owner #OWN-4418',
    awardedOrganisationId: 'org-101',
    awardedOrganisationName: 'Ceylon Apex Civil Engineering (Pvt) Ltd',
    createdAt: '2026-04-12T08:30:00Z',
    updatedAt: '2026-12-04T14:20:00Z',
  },
  {
    id: 'prj-1002',
    referenceCode: 'BZ-PRJ-2026-0158',
    title: 'Peradeniya Boutique Annex',
    district: 'Kandy',
    serviceCategory: 'Commercial Structures',
    status: 'Active',
    complianceStatus: 'UnderAuditReview',
    ownerDisplayAlias: 'Owner #OWN-4892',
    awardedOrganisationId: 'org-102',
    awardedOrganisationName: 'Kandy Heritage Constructions (Pvt) Ltd',
    createdAt: '2026-06-15T11:00:00Z',
    updatedAt: '2026-12-05T02:10:00Z',
  },
  {
    id: 'prj-1003',
    referenceCode: 'BZ-PRJ-2026-0165',
    title: 'Unawatuna Eco-Pavilion Roof & Solar',
    district: 'Galle',
    serviceCategory: 'MEP & Solar Installations',
    status: 'OnHold',
    complianceStatus: 'Restricted',
    ownerDisplayAlias: 'Owner #OWN-5104',
    awardedOrganisationId: 'org-103',
    awardedOrganisationName: 'Southern Coast Infra Works (Pvt) Ltd',
    createdAt: '2026-07-04T09:40:00Z',
    updatedAt: '2026-11-29T16:45:00Z',
  },
  {
    id: 'prj-1004',
    referenceCode: 'BZ-PRJ-2026-0174',
    title: 'Negombo Coastal Villa Shell',
    district: 'Gampaha',
    serviceCategory: 'Residential Villas',
    status: 'HandedOver',
    complianceStatus: 'Compliant',
    ownerDisplayAlias: 'Owner #OWN-3902',
    awardedOrganisationId: 'org-101',
    awardedOrganisationName: 'Ceylon Apex Civil Engineering (Pvt) Ltd',
    createdAt: '2026-02-19T10:15:00Z',
    updatedAt: '2026-12-01T12:00:00Z',
  },
  {
    id: 'prj-1005',
    referenceCode: 'BZ-PRJ-2026-0181',
    title: 'Kurunegala Agro-Cold Storage Bay',
    district: 'Kurunegala',
    serviceCategory: 'Industrial Warehousing',
    status: 'Tendering',
    complianceStatus: 'Compliant',
    ownerDisplayAlias: 'Owner #OWN-6217',
    awardedOrganisationId: null,
    awardedOrganisationName: null,
    createdAt: '2026-11-10T07:50:00Z',
    updatedAt: '2026-12-04T09:15:00Z',
  },
  {
    id: 'prj-1006',
    referenceCode: 'BZ-PRJ-2026-0189',
    title: 'Matara Medical Diagnostic Wing',
    district: 'Matara',
    serviceCategory: 'Commercial Structures',
    status: 'AgreementPending',
    complianceStatus: 'VerificationPending',
    ownerDisplayAlias: 'Owner #OWN-6380',
    awardedOrganisationId: 'org-102',
    awardedOrganisationName: 'Kandy Heritage Constructions (Pvt) Ltd',
    createdAt: '2026-10-22T13:20:00Z',
    updatedAt: '2026-12-03T18:00:00Z',
  },
  {
    id: 'prj-1007',
    referenceCode: 'BZ-PRJ-2026-0194',
    title: 'Battaramulla Courtyard Renovation',
    district: 'Colombo',
    serviceCategory: 'Renovation & Interior Fit-Out',
    status: 'Completed',
    complianceStatus: 'Compliant',
    ownerDisplayAlias: 'Owner #OWN-2811',
    awardedOrganisationId: 'org-101',
    awardedOrganisationName: 'Ceylon Apex Civil Engineering (Pvt) Ltd',
    createdAt: '2026-01-14T09:00:00Z',
    updatedAt: '2026-11-18T17:30:00Z',
  },
  {
    id: 'prj-1008',
    referenceCode: 'BZ-PRJ-2026-0201',
    title: 'Gampaha Solar Carport & Waterproofing',
    district: 'Gampaha',
    serviceCategory: 'Waterproofing & Roofing',
    status: 'Draft',
    complianceStatus: 'Compliant',
    ownerDisplayAlias: 'Owner #OWN-7012',
    awardedOrganisationId: null,
    awardedOrganisationName: null,
    createdAt: '2026-12-03T15:10:00Z',
    updatedAt: '2026-12-04T10:05:00Z',
  },
];

const PROJECT_HISTORIES: Record<string, AdminProjectStatusHistoryItem[]> = {
  'prj-1001': [
    {
      id: 'psh-1',
      fromStatus: null,
      toStatus: 'Draft',
      changedAt: '2026-04-12T08:30:00Z',
      actorRoleLabel: 'ProjectOwner',
    },
    {
      id: 'psh-2',
      fromStatus: 'Draft',
      toStatus: 'Tendering',
      changedAt: '2026-04-20T11:15:00Z',
      actorRoleLabel: 'ProjectOwner',
    },
    {
      id: 'psh-3',
      fromStatus: 'Tendering',
      toStatus: 'AgreementPending',
      changedAt: '2026-05-04T16:40:00Z',
      actorRoleLabel: 'ProjectOwner',
    },
    {
      id: 'psh-4',
      fromStatus: 'AgreementPending',
      toStatus: 'Active',
      changedAt: '2026-05-11T09:00:00Z',
      actorRoleLabel: 'DualSignatureGate',
    },
  ],
  'prj-1003': [
    {
      id: 'psh-5',
      fromStatus: 'AgreementPending',
      toStatus: 'Active',
      changedAt: '2026-08-01T09:00:00Z',
      actorRoleLabel: 'DualSignatureGate',
    },
    {
      id: 'psh-6',
      fromStatus: 'Active',
      toStatus: 'OnHold',
      changedAt: '2026-11-29T16:45:00Z',
      actorRoleLabel: 'GovernancePolicyHold',
    },
  ],
};

/**
 * Temporary swappable stub implementation of ProjectGovernanceService.
 */
@Injectable()
export class StubProjectGovernanceService extends ProjectGovernanceService {
  private readonly projects = structuredClone(INITIAL_PROJECTS);

  override getProjects(query?: AdminProjectQuery): Observable<ListEnvelope<AdminProjectMetadata>> {
    const search = query?.search?.trim().toLowerCase() ?? '';
    const status = query?.status ?? 'ALL';
    const district = query?.district ?? 'ALL';
    const compliance = query?.complianceStatus ?? 'ALL';
    const page = Math.max(1, query?.page ?? 1);
    const pageSize = Math.max(1, query?.pageSize ?? 20);

    const filtered = this.projects.filter((project) => {
      if (status !== 'ALL' && project.status !== status) {
        return false;
      }
      if (district !== 'ALL' && project.district !== district) {
        return false;
      }
      if (compliance !== 'ALL' && project.complianceStatus !== compliance) {
        return false;
      }
      if (!search) {
        return true;
      }
      return (
        project.referenceCode.toLowerCase().includes(search) ||
        project.title.toLowerCase().includes(search) ||
        project.serviceCategory.toLowerCase().includes(search) ||
        (project.awardedOrganisationName?.toLowerCase().includes(search) ?? false)
      );
    });

    const start = (page - 1) * pageSize;
    return of({
      items: structuredClone(filtered.slice(start, start + pageSize)),
      totalCount: filtered.length,
      page,
      pageSize,
    }).pipe(delay(160));
  }

  override getStatusCounts(): Observable<AdminProjectStatusCounts> {
    const counts: AdminProjectStatusCounts = { ALL: this.projects.length };
    for (const item of this.projects) {
      counts[item.status] = (counts[item.status] ?? 0) + 1;
    }
    return of(counts).pipe(delay(100));
  }

  override getProjectDetail(projectId: string): Observable<AdminProjectDetailMetadata> {
    const found = this.projects.find((p) => p.id === projectId);
    if (!found) {
      const error: ApiErrorEnvelope = {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: `Project metadata record ${projectId} was not found.`,
      };
      return throwError(() => error);
    }

    const detail: AdminProjectDetailMetadata = {
      ...structuredClone(found),
      participants: [
        {
          organisationId: null,
          displayLabel: found.ownerDisplayAlias,
          roleLabel: 'ProjectOwner',
          verificationSnapshot: 'Google OIDC Verified',
        },
        ...(found.awardedOrganisationName
          ? [
              {
                organisationId: found.awardedOrganisationId,
                displayLabel: found.awardedOrganisationName,
                roleLabel: 'ContractorOrganisation' as const,
                verificationSnapshot:
                  found.complianceStatus === 'Restricted' ? 'Appealed / On Hold' : 'CIDA Verified',
              },
            ]
          : []),
      ],
      statusHistory: structuredClone(
        PROJECT_HISTORIES[found.id] ?? [
          {
            id: `psh-${found.id}-1`,
            fromStatus: null,
            toStatus: found.status,
            changedAt: found.createdAt,
            actorRoleLabel: 'SystemLifecycle',
          },
        ],
      ),
      privacyRedactionNotice: PRIVACY_REDACTION_NOTICE,
    };

    return of(detail).pipe(delay(140));
  }
}
