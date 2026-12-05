import { DashboardTimeframe, SystemRole } from './admin-enums.model';

export interface AdminDashboardKpis {
  totalRegisteredUsers: number;
  userGrowthPercent: number | null;
  activeProjectsCount: number;
  projectGrowthPercent: number | null;
  pendingVerificationsCount: number;
  appealedVerificationsCount: number;
}

export interface AdminTrendPoint {
  periodLabel: string;
  ownersCount: number;
  contractorsCount: number;
  projectsCount: number;
}

export interface AdminDistributionSlice {
  role: SystemRole;
  label: string;
  count: number;
  percentage: number;
}

/**
 * GET /v1/admin/dashboard aggregate response (GAP-ADM-01: period filter alignment).
 */
export interface AdminDashboardStats {
  timeframe: DashboardTimeframe;
  generatedAt: string;
  kpis: AdminDashboardKpis;
  registrationTrends: AdminTrendPoint[];
  userDistribution: AdminDistributionSlice[];
}
