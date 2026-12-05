import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { AdminDashboardService } from '../../core/services/admin-dashboard.service';
import { AdminDashboardStats, DashboardTimeframe } from '../models';

/**
 * Production HTTP implementation of AdminDashboardService wired to GET /v1/admin/dashboard.
 */
@Injectable()
export class HttpAdminDashboardService extends AdminDashboardService {
  private readonly api = inject(ApiService);

  override getDashboardStats(timeframe: DashboardTimeframe): Observable<AdminDashboardStats> {
    return this.api.get<AdminDashboardStats>(ADMIN_API_ENDPOINTS.dashboard, {
      params: { timeframe },
    });
  }
}
