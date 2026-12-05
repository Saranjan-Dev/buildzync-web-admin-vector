import { Injectable, inject } from '@angular/core';
import { Observable, delay, forkJoin, map } from 'rxjs';
import { AdminDashboardService } from '../../core/services/admin-dashboard.service';
import { ContractorVerificationService } from '../../core/services/contractor-verification.service';
import { DisputeService } from '../../core/services/dispute.service';
import {
  AdminDashboardStats,
  AdminDistributionSlice,
  AdminTrendPoint,
  DashboardTimeframe,
} from '../models';

interface TimeframeBaseline {
  totalOwnersCount: number;
  totalContractorsCount: number;
  siteEngineersCount: number;
  siteSupervisorsCount: number;
  platformAdminsCount: number;
  userGrowthPercent: number;
  activeProjectsCount: number;
  projectGrowthPercent: number;
  openDisputesCount: number;
  trends: AdminTrendPoint[];
}

const TIMEFRAME_DATA: Record<DashboardTimeframe, TimeframeBaseline> = {
  '30d': {
    totalOwnersCount: 312,
    totalContractorsCount: 84,
    siteEngineersCount: 118,
    siteSupervisorsCount: 164,
    platformAdminsCount: 6,
    userGrowthPercent: 14.2,
    activeProjectsCount: 96,
    projectGrowthPercent: 9.8,
    openDisputesCount: 4,
    trends: [
      { periodLabel: 'Wk 1', ownersCount: 52, contractorsCount: 14, projectsCount: 18 },
      { periodLabel: 'Wk 2', ownersCount: 68, contractorsCount: 19, projectsCount: 24 },
      { periodLabel: 'Wk 3', ownersCount: 81, contractorsCount: 22, projectsCount: 27 },
      { periodLabel: 'Wk 4', ownersCount: 111, contractorsCount: 29, projectsCount: 27 },
    ],
  },
  '90d': {
    totalOwnersCount: 745,
    totalContractorsCount: 192,
    siteEngineersCount: 268,
    siteSupervisorsCount: 382,
    platformAdminsCount: 6,
    userGrowthPercent: 21.6,
    activeProjectsCount: 218,
    projectGrowthPercent: 16.4,
    openDisputesCount: 7,
    trends: [
      { periodLabel: 'Oct W1', ownersCount: 88, contractorsCount: 21, projectsCount: 26 },
      { periodLabel: 'Oct W3', ownersCount: 104, contractorsCount: 26, projectsCount: 31 },
      { periodLabel: 'Nov W1', ownersCount: 122, contractorsCount: 32, projectsCount: 35 },
      { periodLabel: 'Nov W3', ownersCount: 136, contractorsCount: 35, projectsCount: 41 },
      { periodLabel: 'Dec W1', ownersCount: 142, contractorsCount: 38, projectsCount: 42 },
      { periodLabel: 'Dec W2', ownersCount: 153, contractorsCount: 40, projectsCount: 43 },
    ],
  },
  all: {
    totalOwnersCount: 1480,
    totalContractorsCount: 342,
    siteEngineersCount: 495,
    siteSupervisorsCount: 710,
    platformAdminsCount: 6,
    userGrowthPercent: 34.5,
    activeProjectsCount: 412,
    projectGrowthPercent: 28.1,
    openDisputesCount: 11,
    trends: [
      { periodLabel: 'Jul', ownersCount: 145, contractorsCount: 34, projectsCount: 42 },
      { periodLabel: 'Aug', ownersCount: 198, contractorsCount: 46, projectsCount: 55 },
      { periodLabel: 'Sep', ownersCount: 234, contractorsCount: 55, projectsCount: 68 },
      { periodLabel: 'Oct', ownersCount: 276, contractorsCount: 64, projectsCount: 79 },
      { periodLabel: 'Nov', ownersCount: 302, contractorsCount: 70, projectsCount: 82 },
      { periodLabel: 'Dec', ownersCount: 325, contractorsCount: 73, projectsCount: 86 },
    ],
  },
};

/**
 * Temporary swappable stub implementation of AdminDashboardService.
 * Computes live verification queue counts from ContractorVerificationService so KPIs stay coherent.
 */
@Injectable()
export class StubAdminDashboardService extends AdminDashboardService {
  private readonly verificationService = inject(ContractorVerificationService);
  private readonly disputeService = inject(DisputeService);

  override getDashboardStats(timeframe: DashboardTimeframe): Observable<AdminDashboardStats> {
    const base = TIMEFRAME_DATA[timeframe];
    const totalUsers =
      base.totalOwnersCount +
      base.totalContractorsCount +
      base.siteEngineersCount +
      base.siteSupervisorsCount +
      base.platformAdminsCount;

    const distribution: AdminDistributionSlice[] = [
      {
        role: 'ProjectOwner',
        label: 'Project Owners',
        count: base.totalOwnersCount,
        percentage: Math.round((base.totalOwnersCount / totalUsers) * 1000) / 10,
      },
      {
        role: 'SiteSupervisor',
        label: 'Site Supervisors',
        count: base.siteSupervisorsCount,
        percentage: Math.round((base.siteSupervisorsCount / totalUsers) * 1000) / 10,
      },
      {
        role: 'SiteEngineer',
        label: 'Site Engineers',
        count: base.siteEngineersCount,
        percentage: Math.round((base.siteEngineersCount / totalUsers) * 1000) / 10,
      },
      {
        role: 'ContractorPM',
        label: 'Contractor PMs',
        count: base.totalContractorsCount,
        percentage: Math.round((base.totalContractorsCount / totalUsers) * 1000) / 10,
      },
      {
        role: 'PlatformAdmin',
        label: 'Platform Admins',
        count: base.platformAdminsCount,
        percentage: Math.round((base.platformAdminsCount / totalUsers) * 1000) / 10,
      },
    ];

    return forkJoin({
      counts: this.verificationService.getStatusCounts(),
      openDisputes: this.disputeService.getOpenDisputesCount(),
    }).pipe(
      delay(220),
      map(({ counts, openDisputes }) => {
        const pendingCount = counts['Pending Review'];
        const needsInfoCount = counts['Needs Information'];
        const appealedCount = counts['Appealed'];
        const verifiedQueueCount = counts['Verified'];

        return {
          timeframe,
          generatedAt: new Date().toISOString(),
          kpis: {
            totalRegisteredUsers: totalUsers,
            totalOwnersCount: base.totalOwnersCount,
            verifiedContractorsCount: Math.max(verifiedQueueCount, Math.round(base.totalContractorsCount * 0.72)),
            userGrowthPercent: base.userGrowthPercent,
            activeProjectsCount: base.activeProjectsCount,
            projectGrowthPercent: base.projectGrowthPercent,
            pendingVerificationsCount: pendingCount,
            appealedVerificationsCount: appealedCount,
            openDisputesCount: openDisputes + appealedCount,
          },
          registrationTrends: base.trends,
          userDistribution: distribution,
          quickActionQueues: [
            {
              id: 'qa-pending-verifications',
              title: 'Pending BRN / CIDA Reviews',
              description:
                'Newly submitted contracting firms awaiting 4-point compliance checklist inspection.',
              count: pendingCount,
              priority: pendingCount > 0 ? 'high' : 'normal',
              route: '/admin/verifications',
              queryParams: { state: 'Pending Review' },
              ctaLabel: 'Review Queue',
            },
            {
              id: 'qa-escalated-disputes',
              title: 'Escalated Project Disputes',
              description:
                'Contested variation deltas, milestone claims, and handover returns awaiting admin ruling.',
              count: openDisputes,
              priority: openDisputes > 0 ? 'high' : 'normal',
              route: '/admin/disputes',
              ctaLabel: 'Open Disputes',
            },
            {
              id: 'qa-appealed-cases',
              title: 'Formal Verification Appeals',
              description:
                'Rejected or suspended firms submitting formal rectification statements for adjudication.',
              count: appealedCount,
              priority: appealedCount > 0 ? 'medium' : 'normal',
              route: '/admin/verifications',
              queryParams: { state: 'Appealed' },
              ctaLabel: 'Inspect Appeals',
            },
            {
              id: 'qa-needs-info',
              title: 'Awaiting Contractor Resubmission',
              description:
                'Cases returned for missing CIDA renewal certificates or tax clearance documentation.',
              count: needsInfoCount,
              priority: 'medium',
              route: '/admin/verifications',
              queryParams: { state: 'Needs Information' },
              ctaLabel: 'Track Resubmissions',
            },
            {
              id: 'qa-project-oversight',
              title: 'Metadata-Only Project Oversight',
              description:
                'Monitor active construction lifecycles across districts under tenant privacy locks.',
              count: base.activeProjectsCount,
              priority: 'normal',
              route: '/admin/projects',
              ctaLabel: 'Open Registry',
            },
          ],
        };
      }),
    );
  }
}
