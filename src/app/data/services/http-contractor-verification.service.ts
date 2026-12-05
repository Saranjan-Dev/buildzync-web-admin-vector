import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { ContractorVerificationService } from '../../core/services/contractor-verification.service';
import {
  ContractorSuspensionCommand,
  ListEnvelope,
  VerificationChecklistItem,
  VerificationDecisionCommand,
  VerificationQueueQuery,
  VerificationStatusCounts,
  VerificationSubmission,
} from '../models';

/**
 * Production HTTP implementation of ContractorVerificationService wired to .NET Admin endpoints.
 */
@Injectable()
export class HttpContractorVerificationService extends ContractorVerificationService {
  private readonly api = inject(ApiService);

  override getQueue(query?: VerificationQueueQuery): Observable<ListEnvelope<VerificationSubmission>> {
    return this.api.get<ListEnvelope<VerificationSubmission>>(
      ADMIN_API_ENDPOINTS.verification.list,
      {
        params: {
          search: query?.search,
          verificationState:
            query?.verificationState && query.verificationState !== 'ALL'
              ? query.verificationState
              : undefined,
          accountState:
            query?.accountState && query.accountState !== 'ALL' ? query.accountState : undefined,
          cidaGrade: query?.cidaGrade && query.cidaGrade !== 'ALL' ? query.cidaGrade : undefined,
          page: query?.page,
          pageSize: query?.pageSize,
        },
      },
    );
  }

  override getStatusCounts(): Observable<VerificationStatusCounts> {
    return this.getQueue({ page: 1, pageSize: 200 }).pipe(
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
    return this.api.get<VerificationSubmission>(
      ADMIN_API_ENDPOINTS.verification.detail(submissionId),
    );
  }

  override updateChecklist(
    submissionId: string,
    checklist: VerificationChecklistItem[],
  ): Observable<VerificationSubmission> {
    return this.api.patch<VerificationSubmission, { checklist: VerificationChecklistItem[] }>(
      ADMIN_API_ENDPOINTS.verification.detail(submissionId),
      { checklist },
    );
  }

  override submitDecision(
    submissionId: string,
    command: VerificationDecisionCommand,
  ): Observable<VerificationSubmission> {
    return this.api.post<VerificationSubmission, VerificationDecisionCommand>(
      ADMIN_API_ENDPOINTS.verification.decision(submissionId),
      command,
    );
  }

  override suspendContractor(
    submissionId: string,
    command: ContractorSuspensionCommand,
  ): Observable<VerificationSubmission> {
    return this.getSubmissionById(submissionId).pipe(
      switchMap((submission) =>
        this.api
          .post<void, ContractorSuspensionCommand>(
            ADMIN_API_ENDPOINTS.users.restrict(submission.applicantUserId),
            command,
          )
          .pipe(switchMap(() => this.getSubmissionById(submissionId))),
      ),
    );
  }
}
