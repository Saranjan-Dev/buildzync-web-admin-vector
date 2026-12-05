import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { UserGovernanceService } from '../../core/services/user-governance.service';
import {
  AdminUserAccount,
  AdminUserDetail,
  AdminUserDirectoryQuery,
  AdminUserReactivateRequest,
  AdminUserRestrictRequest,
  ListEnvelope,
} from '../models';

/**
 * Production HTTP implementation of UserGovernanceService wired to .NET Admin endpoints.
 */
@Injectable()
export class HttpUserGovernanceService extends UserGovernanceService {
  private readonly api = inject(ApiService);

  override getUsers(query?: AdminUserDirectoryQuery): Observable<ListEnvelope<AdminUserAccount>> {
    return this.api.get<ListEnvelope<AdminUserAccount>>(ADMIN_API_ENDPOINTS.users.list, {
      params: {
        search: query?.search,
        role: query?.role && query.role !== 'ALL' ? query.role : undefined,
        accountState:
          query?.accountState && query.accountState !== 'ALL' ? query.accountState : undefined,
        page: query?.page,
        pageSize: query?.pageSize,
      },
    });
  }

  override getUserById(userId: string): Observable<AdminUserDetail> {
    return this.api.get<AdminUserDetail>(ADMIN_API_ENDPOINTS.users.detail(userId));
  }

  override restrictUser(
    userId: string,
    request: AdminUserRestrictRequest,
  ): Observable<AdminUserDetail> {
    return this.api.post<AdminUserDetail, AdminUserRestrictRequest>(
      ADMIN_API_ENDPOINTS.users.restrict(userId),
      request,
    );
  }

  override reactivateUser(
    userId: string,
    request: AdminUserReactivateRequest,
  ): Observable<AdminUserDetail> {
    return this.api.post<AdminUserDetail, AdminUserReactivateRequest>(
      ADMIN_API_ENDPOINTS.users.reactivate(userId),
      request,
    );
  }
}
