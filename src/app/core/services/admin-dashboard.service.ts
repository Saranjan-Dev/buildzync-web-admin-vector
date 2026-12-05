import { Observable } from 'rxjs';
import { AdminDashboardStats, DashboardTimeframe } from '../../data/models';

/**
 * Abstract Platform Admin Executive Dashboard data contract.
 * Implemented by StubAdminDashboardService (development) or HttpAdminDashboardService (.NET API).
 */
export abstract class AdminDashboardService {
  abstract getDashboardStats(timeframe: DashboardTimeframe): Observable<AdminDashboardStats>;
}
