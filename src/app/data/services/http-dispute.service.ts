import { Injectable, inject } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { DisputeService } from '../../core/services/dispute.service';
import {
  BackendAdminDisputeDetailResponse,
  BackendListEnvelope,
  clampPageSize,
  mapDisputeDetail,
  toBackendDisputeCategory,
  toBackendDisputeStatus,
} from '../mappers/backend-dto.mappers';
import {
  ApiErrorEnvelope,
  DisputeCaseDetail,
  DisputeCaseSummary,
  DisputeQueueQuery,
  DisputeRulingCommand,
  DisputeRulingDisposition,
  DisputeStatusUpdateCommand,
  ListEnvelope,
} from '../models';

function mapDispositionToClaimAction(disposition: DisputeRulingDisposition): string {
  switch (disposition) {
    case 'UpholdContractor':
      return 'ApproveClaim';
    case 'UpholdOwner':
    case 'ReturnForRectification':
      return 'RejectClaim';
    default:
      return 'None';
  }
}

/**
 * Live HTTP implementation of DisputeService wired to .NET 10 Admin endpoints:
 * - GET /api/v1/admin/disputes
 * - GET /api/v1/admin/disputes/{disputeId}
 * - POST /api/v1/admin/disputes/{disputeId}/resolve
 */
@Injectable()
export class HttpDisputeService extends DisputeService {
  private readonly api = inject(ApiService);

  override getDisputes(query?: DisputeQueueQuery): Observable<ListEnvelope<DisputeCaseSummary>> {
    return this.api
      .get<BackendListEnvelope<BackendAdminDisputeDetailResponse>>(
        ADMIN_API_ENDPOINTS.disputes.list,
        {
          params: {
            category: toBackendDisputeCategory(query?.category),
            status: toBackendDisputeStatus(query?.status),
            page: query?.page ?? 1,
            pageSize: clampPageSize(query?.pageSize, 25),
          },
        },
      )
      .pipe(
        map((envelope) => {
          let items: DisputeCaseSummary[] = envelope.items.map(mapDisputeDetail);

          if (query?.severity && query.severity !== 'ALL') {
            items = items.filter((item) => item.severity === query.severity);
          }

          const term = query?.search?.trim().toLowerCase();
          if (term) {
            items = items.filter(
              (item) =>
                item.caseRef.toLowerCase().includes(term) ||
                item.projectRef.toLowerCase().includes(term) ||
                item.projectTitle.toLowerCase().includes(term) ||
                item.summary.toLowerCase().includes(term),
            );
          }

          return {
            items,
            totalCount: envelope.totalCount,
            page: envelope.page,
            pageSize: envelope.pageSize,
          };
        }),
      );
  }

  override getOpenDisputesCount(): Observable<number> {
    return this.getDisputes({ page: 1, pageSize: 100 }).pipe(
      map(
        (envelope) =>
          envelope.items.filter(
            (item) =>
              item.status === 'Escalated' ||
              item.status === 'UnderReview' ||
              item.status === 'EvidenceRequested',
          ).length,
      ),
    );
  }

  override getDisputeById(disputeId: string): Observable<DisputeCaseDetail> {
    return this.api
      .get<BackendAdminDisputeDetailResponse>(ADMIN_API_ENDPOINTS.disputes.detail(disputeId))
      .pipe(map(mapDisputeDetail));
  }

  override updateStatus(
    disputeId: string,
    command: DisputeStatusUpdateCommand,
  ): Observable<DisputeCaseDetail> {
    if (command.nextStatus === 'Closed') {
      return this.api
        .post<
          BackendAdminDisputeDetailResponse,
          {
            resolutionNotes: string;
            targetStatus: string;
            expectedRowVersion?: number;
          }
        >(ADMIN_API_ENDPOINTS.disputes.resolve(disputeId), {
          resolutionNotes: command.note,
          targetStatus: 'Closed',
          expectedRowVersion: command.expectedVersion,
        })
        .pipe(map(mapDisputeDetail));
    }

    const unsupported: ApiErrorEnvelope = {
      status: 422,
      code: 'USE_RESOLVE_RULING',
      message:
        'Use the Issue Administrative Ruling form to resolve or close this dispute via the live API.',
    };
    return throwError(() => unsupported);
  }

  override submitRuling(
    disputeId: string,
    command: DisputeRulingCommand,
  ): Observable<DisputeCaseDetail> {
    const resolutionNotes = `[${command.policyRef}] (${command.disposition}) ${command.directiveSummary} — ${command.rationale}`;

    return this.api
      .post<
        BackendAdminDisputeDetailResponse,
        {
          resolutionNotes: string;
          targetStatus: string;
          claimResolutionAction: string;
          expectedRowVersion: number;
        }
      >(ADMIN_API_ENDPOINTS.disputes.resolve(disputeId), {
        resolutionNotes,
        targetStatus: 'Resolved',
        claimResolutionAction: mapDispositionToClaimAction(command.disposition),
        expectedRowVersion: command.expectedVersion,
      })
      .pipe(map(mapDisputeDetail));
  }
}
