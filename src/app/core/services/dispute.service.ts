import { Observable } from 'rxjs';
import {
  DisputeCaseDetail,
  DisputeCaseSummary,
  DisputeQueueQuery,
  DisputeRulingCommand,
  DisputeStatusUpdateCommand,
  ListEnvelope,
} from '../../data/models';

/**
 * Abstract Escalated Disputes & Governance Rulings contract.
 * Implemented by StubDisputeService (development) or HttpDisputeService (.NET API).
 */
export abstract class DisputeService {
  abstract getDisputes(query?: DisputeQueueQuery): Observable<ListEnvelope<DisputeCaseSummary>>;
  abstract getOpenDisputesCount(): Observable<number>;
  abstract getDisputeById(disputeId: string): Observable<DisputeCaseDetail>;
  abstract updateStatus(
    disputeId: string,
    command: DisputeStatusUpdateCommand,
  ): Observable<DisputeCaseDetail>;
  abstract submitRuling(
    disputeId: string,
    command: DisputeRulingCommand,
  ): Observable<DisputeCaseDetail>;
}
