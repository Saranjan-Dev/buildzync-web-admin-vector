import { Observable } from 'rxjs';
import {
  AdminUserAccount,
  AdminUserDetail,
  AdminUserDirectoryQuery,
  AdminUserReactivateRequest,
  AdminUserRestrictRequest,
  ListEnvelope,
} from '../../data/models';

/**
 * Abstract Platform User & Organisation Governance contract.
 * Implemented by StubUserGovernanceService (development) or HttpUserGovernanceService (.NET API).
 */
export abstract class UserGovernanceService {
  abstract getUsers(query?: AdminUserDirectoryQuery): Observable<ListEnvelope<AdminUserAccount>>;
  abstract getUserById(userId: string): Observable<AdminUserDetail>;
  abstract restrictUser(
    userId: string,
    request: AdminUserRestrictRequest,
  ): Observable<AdminUserDetail>;
  abstract reactivateUser(
    userId: string,
    request: AdminUserReactivateRequest,
  ): Observable<AdminUserDetail>;
}
