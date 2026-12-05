import { Observable } from 'rxjs';
import {
  AdminProjectDetailMetadata,
  AdminProjectMetadata,
  AdminProjectQuery,
  AdminProjectStatusCounts,
  ListEnvelope,
} from '../../data/models';

/**
 * Abstract Metadata-Only Project Oversight contract.
 * Implemented by StubProjectGovernanceService (development) or HttpProjectGovernanceService (.NET API).
 */
export abstract class ProjectGovernanceService {
  abstract getProjects(query?: AdminProjectQuery): Observable<ListEnvelope<AdminProjectMetadata>>;
  abstract getStatusCounts(): Observable<AdminProjectStatusCounts>;
  abstract getProjectDetail(projectId: string): Observable<AdminProjectDetailMetadata>;
}
