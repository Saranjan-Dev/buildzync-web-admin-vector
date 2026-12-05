import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { DisputeService } from '../../core/services/dispute.service';
import {
  DisputeCaseDetail,
  DisputeCaseSummary,
  DisputeQueueQuery,
  DisputeRulingCommand,
  DisputeStatusUpdateCommand,
  ListEnvelope,
} from '../models';

/**
 * Production HTTP implementation of DisputeService wired to .NET Admin endpoints.
 */
@Injectable()
export class HttpDisputeService extends DisputeService {
  private readonly api = inject(ApiService);

  override getDisputes(query?: DisputeQueueQuery): Observable<ListEnvelope<DisputeCaseSummary>> {
    return this.api.get<ListEnvelope<DisputeCaseSummary>>(ADMIN_API_ENDPOINTS.disputes.list, {
      params: {
        search: query?.search,
        category: query?.category && query.category !== 'ALL' ? query.category : undefined,
        status: query?.status && query.status !== 'ALL' ? query.status : undefined,
        severity: query?.severity && query.severity !== 'ALL' ? query.severity : undefined,
        page: query?.page,
        pageSize: query?.pageSize,
      },
    });
  }

  override getOpenDisputesCount(): Observable<number> {
    return this.getDisputes({ page: 1, pageSize: 200 }).pipe(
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
    return this.api.get<DisputeCaseDetail>(ADMIN_API_ENDPOINTS.disputes.detail(disputeId));
  }

  override updateStatus(
    disputeId: string,
    command: DisputeStatusUpdateCommand,
  ): Observable<DisputeCaseDetail> {
    return this.api.post<DisputeCaseDetail, DisputeStatusUpdateCommand>(
      ADMIN_API_ENDPOINTS.disputes.status(disputeId),
      command,
    );
  }

  override submitRuling(
    disputeId: string,
    command: DisputeRulingCommand,
  ): Observable<DisputeCaseDetail> {
    return this.api.post<DisputeCaseDetail, DisputeRulingCommand>(
      ADMIN_API_ENDPOINTS.disputes.ruling(disputeId),
      command,
    );
  }
}
