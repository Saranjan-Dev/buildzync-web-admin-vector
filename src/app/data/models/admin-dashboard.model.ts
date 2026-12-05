import { DashboardTimeframe, SystemRole } from './admin-enums.model';

export interface AdminDashboardKpis {
  totalRegisteredUsers: number;
  totalOwnersCount: number;
  verifiedContractorsCount: number;
  userGrowthPercent: number | null;
  activeProjectsCount: number;
  projectGrowthPercent: number | null;
  pendingVerificationsCount: number;
  appealedVerificationsCount: number;
  openDisputesCount: number;
}

export interface AdminQuickActionItem {
  id: string;
  title: string;
  description: string;
  count: number;
  priority: 'high' | 'medium' | 'normal';
  route: string;
  queryParams?: Record<string, string>;
  ctaLabel: string;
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
  quickActionQueues: AdminQuickActionItem[];
}
