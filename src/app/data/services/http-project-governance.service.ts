import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { ProjectGovernanceService } from '../../core/services/project-governance.service';
import {
  BackendAdminProjectDetailMetadataResponse,
  BackendAdminProjectMetadataResponse,
  BackendListEnvelope,
  clampPageSize,
  mapProjectDetailMetadata,
  mapProjectMetadata,
} from '../mappers/backend-dto.mappers';
import {
  AdminProjectDetailMetadata,
  AdminProjectMetadata,
  AdminProjectQuery,
  AdminProjectStatusCounts,
  ListEnvelope,
  ProjectStatus,
} from '../models';

function toBackendProjectStatus(status?: ProjectStatus | 'ALL'): string | undefined {
  if (!status || status === 'ALL') {
    return undefined;
  }
  switch (status) {
    case 'Closed':
      return 'Archived';
    case 'DirectRequest':
    case 'PrivateInternal':
    case 'Cancelled':
      return undefined;
    default:
      return status;
  }
}

/**
 * Live HTTP implementation of ProjectGovernanceService wired to .NET 10 Admin endpoints:
 * - GET /api/v1/admin/projects
 * - GET /api/v1/admin/projects/{projectId}
 */
@Injectable()
export class HttpProjectGovernanceService extends ProjectGovernanceService {
  private readonly api = inject(ApiService);

  override getProjects(query?: AdminProjectQuery): Observable<ListEnvelope<AdminProjectMetadata>> {
    return this.api
      .get<BackendListEnvelope<BackendAdminProjectMetadataResponse>>(
        ADMIN_API_ENDPOINTS.projects.list,
        {
          params: {
            search: query?.search,
            status: toBackendProjectStatus(query?.status),
            district: query?.district && query.district !== 'ALL' ? query.district : undefined,
            page: query?.page ?? 1,
            pageSize: clampPageSize(query?.pageSize, 25),
          },
        },
      )
      .pipe(
        map((envelope) => {
          let items = envelope.items.map(mapProjectMetadata);
          if (query?.complianceStatus && query.complianceStatus !== 'ALL') {
            items = items.filter((item) => item.complianceStatus === query.complianceStatus);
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

  override getStatusCounts(): Observable<AdminProjectStatusCounts> {
    return this.getProjects({ page: 1, pageSize: 100 }).pipe(
      map((envelope) => {
        const counts: AdminProjectStatusCounts = { ALL: envelope.totalCount };
        for (const item of envelope.items) {
          counts[item.status] = (counts[item.status] ?? 0) + 1;
        }
        return counts;
      }),
    );
  }

  override getProjectDetail(projectId: string): Observable<AdminProjectDetailMetadata> {
    return this.api
      .get<BackendAdminProjectDetailMetadataResponse>(
        ADMIN_API_ENDPOINTS.projects.detail(projectId),
      )
      .pipe(map(mapProjectDetailMetadata));
  }
}
