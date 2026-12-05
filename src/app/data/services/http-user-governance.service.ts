import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { UserGovernanceService } from '../../core/services/user-governance.service';
import {
  BackendAdminUserDetailResponse,
  BackendAdminUserSummaryResponse,
  BackendListEnvelope,
  clampPageSize,
  mapUserDetail,
  mapUserSummary,
} from '../mappers/backend-dto.mappers';
import {
  AdminUserAccount,
  AdminUserDetail,
  AdminUserDirectoryQuery,
  AdminUserReactivateRequest,
  AdminUserRestrictRequest,
  ListEnvelope,
} from '../models';

/**
 * Live HTTP implementation of UserGovernanceService wired to .NET 10 Admin endpoints:
 * - GET /api/v1/admin/users
 * - GET /api/v1/admin/users/{userId}
 * - POST /api/v1/admin/users/{userId}/suspend
 * - POST /api/v1/admin/users/{userId}/reinstate
 */
@Injectable()
export class HttpUserGovernanceService extends UserGovernanceService {
  private readonly api = inject(ApiService);

  override getUsers(query?: AdminUserDirectoryQuery): Observable<ListEnvelope<AdminUserAccount>> {
    return this.api
      .get<BackendListEnvelope<BackendAdminUserSummaryResponse>>(ADMIN_API_ENDPOINTS.users.list, {
        params: {
          search: query?.search,
          role: query?.role && query.role !== 'ALL' ? query.role : undefined,
          accountState:
            query?.accountState && query.accountState !== 'ALL' ? query.accountState : undefined,
          page: query?.page ?? 1,
          pageSize: clampPageSize(query?.pageSize, 25),
        },
      })
      .pipe(
        map((envelope) => ({
          items: envelope.items.map(mapUserSummary),
          totalCount: envelope.totalCount,
          page: envelope.page,
          pageSize: envelope.pageSize,
        })),
      );
  }

  override getUserById(userId: string): Observable<AdminUserDetail> {
    return this.api
      .get<BackendAdminUserDetailResponse>(ADMIN_API_ENDPOINTS.users.detail(userId))
      .pipe(map(mapUserDetail));
  }

  override restrictUser(
    userId: string,
    request: AdminUserRestrictRequest,
  ): Observable<AdminUserDetail> {
    const rationale = request.policyReference
      ? `[${request.policyReference}] ${request.rationale}`
      : request.rationale;

    return this.api
      .post<BackendAdminUserDetailResponse, { rationale: string }>(
        ADMIN_API_ENDPOINTS.users.suspend(userId),
        { rationale },
      )
      .pipe(map(mapUserDetail));
  }

  override reactivateUser(
    userId: string,
    request: AdminUserReactivateRequest,
  ): Observable<AdminUserDetail> {
    return this.api
      .post<BackendAdminUserDetailResponse, { rationale: string }>(
        ADMIN_API_ENDPOINTS.users.reinstate(userId),
        { rationale: request.rationale },
      )
      .pipe(map(mapUserDetail));
  }
}
