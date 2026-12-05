import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { ContractorVerificationService } from '../../core/services/contractor-verification.service';
import {
  BackendAdminVerificationDetailResponse,
  BackendAdminVerificationQueueItemResponse,
  BackendListEnvelope,
  clampPageSize,
  mapVerificationDetail,
  mapVerificationQueueItem,
  toBackendVerificationStatusFilter,
} from '../mappers/backend-dto.mappers';
import {
  ContractorSuspensionCommand,
  ListEnvelope,
  VerificationChecklistItem,
  VerificationDecisionCommand,
  VerificationQueueQuery,
  VerificationStatusCounts,
  VerificationSubmission,
} from '../models';

interface BackendVerificationDecisionResponse {
  verificationId?: string | null;
  companyId: string;
  companyVerificationState: string;
  submissionStatus?: string | null;
}

/**
 * Live HTTP implementation of ContractorVerificationService wired to .NET 10 Admin endpoints:
 * - GET /api/v1/admin/verifications
 * - GET /api/v1/admin/verifications/{verificationId}
 * - POST /api/v1/admin/verifications/{verificationId}/approve
 * - POST /api/v1/admin/verifications/{verificationId}/reject
 * - POST /api/v1/admin/companies/{companyId}/suspend
 */
@Injectable()
export class HttpContractorVerificationService extends ContractorVerificationService {
  private readonly api = inject(ApiService);
  private readonly checklistDrafts = new Map<string, VerificationChecklistItem[]>();

  override getQueue(query?: VerificationQueueQuery): Observable<ListEnvelope<VerificationSubmission>> {
    return this.api
      .get<BackendListEnvelope<BackendAdminVerificationQueueItemResponse>>(
        ADMIN_API_ENDPOINTS.verifications.list,
        {
          params: {
            search: query?.search,
            status: toBackendVerificationStatusFilter(query?.verificationState),
            cidaGrade: query?.cidaGrade && query.cidaGrade !== 'ALL' ? query.cidaGrade : undefined,
            page: query?.page ?? 1,
            pageSize: clampPageSize(query?.pageSize, 20),
          },
        },
      )
      .pipe(
        map((envelope) => {
          let items = envelope.items.map(mapVerificationQueueItem);
          if (query?.accountState && query.accountState !== 'ALL') {
            items = items.filter((item) => item.accountStateSnapshot === query.accountState);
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

  override getStatusCounts(): Observable<VerificationStatusCounts> {
    return this.getQueue({ page: 1, pageSize: 100 }).pipe(
      map((envelope) => {
        const counts: VerificationStatusCounts = {
          Unverified: 0,
          'Pending Review': 0,
          'Needs Information': 0,
          Verified: 0,
          Rejected: 0,
          Expired: 0,
          Revoked: 0,
          Appealed: 0,
        };
        for (const item of envelope.items) {
          counts[item.verificationState] = (counts[item.verificationState] ?? 0) + 1;
        }
        return counts;
      }),
    );
  }

  override getSubmissionById(submissionId: string): Observable<VerificationSubmission> {
    return this.api
      .get<BackendAdminVerificationDetailResponse>(
        ADMIN_API_ENDPOINTS.verifications.detail(submissionId),
      )
      .pipe(
        map((dto) =>
          mapVerificationDetail(dto, this.checklistDrafts.get(dto.verificationId)),
        ),
      );
  }

  override updateChecklist(
    submissionId: string,
    checklist: VerificationChecklistItem[],
  ): Observable<VerificationSubmission> {
    this.checklistDrafts.set(
      submissionId,
      checklist.map((item) => ({ ...item })),
    );
    return this.getSubmissionById(submissionId);
  }

  override submitDecision(
    submissionId: string,
    command: VerificationDecisionCommand,
  ): Observable<VerificationSubmission> {
    const checklistCodes = command.checklist
      .filter((item) => item.checked)
      .map((item) => item.code);

    this.checklistDrafts.set(
      submissionId,
      command.checklist.map((item) => ({ ...item })),
    );

    if (command.decision === 'Verified') {
      return this.api
        .post<
          BackendVerificationDecisionResponse,
          {
            verifiedScopeLabel?: string | null;
            verificationExpiresAt?: string | null;
            rationale?: string | null;
            checklistState?: string[];
          }
        >(ADMIN_API_ENDPOINTS.verifications.approve(submissionId), {
          verifiedScopeLabel: command.verifiedScope ?? null,
          verificationExpiresAt: command.expiresAt ?? null,
          rationale: command.reason,
          checklistState: checklistCodes,
        })
        .pipe(switchMap(() => this.getSubmissionById(submissionId)));
    }

    if (command.decision === 'Revoked') {
      return this.getSubmissionById(submissionId).pipe(
        switchMap((submission) =>
          this.api
            .post<BackendVerificationDecisionResponse, { reason: string }>(
              ADMIN_API_ENDPOINTS.verifications.suspendCompany(submission.orgId),
              { reason: command.reason },
            )
            .pipe(switchMap(() => this.getSubmissionById(submissionId))),
        ),
      );
    }

    // 'Rejected' or 'Needs Information'
    const reasonText =
      command.decision === 'Needs Information'
        ? `[Resubmission Requested] ${command.reason}`
        : command.reason;

    return this.api
      .post<BackendVerificationDecisionResponse, { reason: string }>(
        ADMIN_API_ENDPOINTS.verifications.reject(submissionId),
        { reason: reasonText },
      )
      .pipe(switchMap(() => this.getSubmissionById(submissionId)));
  }

  override suspendContractor(
    submissionId: string,
    command: ContractorSuspensionCommand,
  ): Observable<VerificationSubmission> {
    return this.getSubmissionById(submissionId).pipe(
      switchMap((submission) =>
        this.api
          .post<BackendVerificationDecisionResponse, { reason: string }>(
            ADMIN_API_ENDPOINTS.verifications.suspendCompany(submission.orgId),
            {
              reason: command.policyRef
                ? `[${command.policyRef}] ${command.reason}`
                : command.reason,
            },
          )
          .pipe(switchMap(() => this.getSubmissionById(submissionId))),
      ),
    );
  }
}
