import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { ProjectGovernanceService } from '../../core/services/project-governance.service';
import {
  AdminProjectDetailMetadata,
  AdminProjectMetadata,
  AdminProjectQuery,
  AdminProjectStatusCounts,
  ListEnvelope,
} from '../models';

/**
 * Production HTTP implementation of ProjectGovernanceService wired to .NET Admin endpoints.
 */
@Injectable()
export class HttpProjectGovernanceService extends ProjectGovernanceService {
  private readonly api = inject(ApiService);

  override getProjects(query?: AdminProjectQuery): Observable<ListEnvelope<AdminProjectMetadata>> {
    return this.api.get<ListEnvelope<AdminProjectMetadata>>(ADMIN_API_ENDPOINTS.projects.list, {
      params: {
        search: query?.search,
        status: query?.status && query.status !== 'ALL' ? query.status : undefined,
        district: query?.district && query.district !== 'ALL' ? query.district : undefined,
        complianceStatus:
          query?.complianceStatus && query.complianceStatus !== 'ALL'
            ? query.complianceStatus
            : undefined,
        page: query?.page,
        pageSize: query?.pageSize,
      },
    });
  }

  override getStatusCounts(): Observable<AdminProjectStatusCounts> {
    return this.getProjects({ page: 1, pageSize: 250 }).pipe(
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
    return this.api.get<AdminProjectDetailMetadata>(ADMIN_API_ENDPOINTS.projects.detail(projectId));
  }
}
