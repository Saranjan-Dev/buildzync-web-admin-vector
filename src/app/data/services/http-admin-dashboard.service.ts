import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { AdminDashboardService } from '../../core/services/admin-dashboard.service';
import {
  BackendAdminDashboardResponse,
  mapDashboardResponse,
} from '../mappers/backend-dto.mappers';
import { AdminDashboardStats, DashboardTimeframe } from '../models';

function toBackendTimeframe(timeframe: DashboardTimeframe): string {
  switch (timeframe) {
    case '90d':
      return 'Last90Days';
    case 'all':
      return 'AllTime';
    case '30d':
    default:
      return 'Last30Days';
  }
}

/**
 * Live HTTP implementation of AdminDashboardService wired to GET /api/v1/admin/dashboard.
 */
@Injectable()
export class HttpAdminDashboardService extends AdminDashboardService {
  private readonly api = inject(ApiService);

  override getDashboardStats(timeframe: DashboardTimeframe): Observable<AdminDashboardStats> {
    return this.api
      .get<BackendAdminDashboardResponse>(ADMIN_API_ENDPOINTS.dashboard, {
        params: { timeframe: toBackendTimeframe(timeframe) },
      })
      .pipe(map((dto) => mapDashboardResponse(dto, timeframe)));
  }
}
