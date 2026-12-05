import { Observable } from 'rxjs';
import {
  ContractorSuspensionCommand,
  ListEnvelope,
  VerificationChecklistItem,
  VerificationDecisionCommand,
  VerificationQueueQuery,
  VerificationStatusCounts,
  VerificationSubmission,
} from '../../data/models';

/**
 * Abstract Contractor BRN/CIDA Verification Queue & Governance contract.
 * Implemented by StubContractorVerificationService (development) or HttpContractorVerificationService (.NET API).
 */
export abstract class ContractorVerificationService {
  abstract getQueue(query?: VerificationQueueQuery): Observable<ListEnvelope<VerificationSubmission>>;
  abstract getStatusCounts(): Observable<VerificationStatusCounts>;
  abstract getSubmissionById(submissionId: string): Observable<VerificationSubmission>;
  abstract updateChecklist(
    submissionId: string,
    checklist: VerificationChecklistItem[],
  ): Observable<VerificationSubmission>;
  abstract submitDecision(
    submissionId: string,
    command: VerificationDecisionCommand,
  ): Observable<VerificationSubmission>;
  abstract suspendContractor(
    submissionId: string,
    command: ContractorSuspensionCommand,
  ): Observable<VerificationSubmission>;
}
