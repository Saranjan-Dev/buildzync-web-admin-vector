import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { AdminDashboardService } from '../../core/services/admin-dashboard.service';
import {
  AdminDashboardStats,
  ApiErrorEnvelope,
  DashboardTimeframe,
  SystemRole,
} from '../../data/models';
import { BzIconComponent, EmptyStateComponent, StatusBadgeComponent } from '../../shared/components';

interface TimeframeOption {
  value: DashboardTimeframe;
  label: string;
}

interface ChartSeriesPoint {
  x: number;
  y: number;
  label: string;
  value: number;
}

interface TrendChartModel {
  ownersLine: string;
  contractorsLine: string;
  projectsLine: string;
  ownersPoints: ChartSeriesPoint[];
  contractorsPoints: ChartSeriesPoint[];
  projectsPoints: ChartSeriesPoint[];
  labels: Array<{ x: number; text: string }>;
  gridLines: Array<{ y: number; value: number }>;
}

interface DonutSegmentModel {
  role: SystemRole;
  label: string;
  count: number;
  percentage: number;
  color: string;
  dashArray: string;
  dashOffset: number;
}

const TIMEFRAME_OPTIONS: readonly TimeframeOption[] = [
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
  { value: 'all', label: 'All Time' },
];

const ROLE_COLORS: Record<SystemRole, string> = {
  ProjectOwner: '#00A8FF',
  SiteSupervisor: '#10B981',
  SiteEngineer: '#8B5CF6',
  ContractorPM: '#FF7A00',
  PlatformAdmin: '#0B132B',
};

const DONUT_RADIUS = 64;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

/**
 * ADM-SCR-003: Platform Command Executive Dashboard (/admin/dashboard).
 */
@Component({
  selector: 'app-executive-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    DecimalPipe,
    DatePipe,
    BzIconComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
  ],
  templateUrl: './executive-dashboard.component.html',
  styleUrl: './executive-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExecutiveDashboardComponent {
  private readonly dashboardService = inject(AdminDashboardService);
  private readonly authService = inject(AdminAuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly timeframeOptions = TIMEFRAME_OPTIONS;
  protected readonly selectedTimeframe = signal<DashboardTimeframe>('30d');
  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly stats = signal<AdminDashboardStats | null>(null);

  protected readonly trendChart = computed<TrendChartModel | null>(() => {
    const current = this.stats();
    if (!current || current.registrationTrends.length === 0) {
      return null;
    }

    const points = current.registrationTrends;
    const width = 560;
    const height = 220;
    const padLeft = 42;
    const padRight = 22;
    const padTop = 18;
    const padBottom = 34;
    const plotWidth = width - padLeft - padRight;
    const plotHeight = height - padTop - padBottom;

    const rawMax = Math.max(
      10,
      ...points.flatMap((p) => [p.ownersCount, p.contractorsCount, p.projectsCount]),
    );
    const maxVal = Math.ceil(rawMax / 20) * 20;
    const stepX = points.length > 1 ? plotWidth / (points.length - 1) : 0;

    const toCoord = (index: number, value: number): { x: number; y: number } => {
      const x = points.length === 1 ? padLeft + plotWidth / 2 : padLeft + index * stepX;
      const y = padTop + plotHeight - (value / maxVal) * plotHeight;
      return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
    };

    const ownersPoints: ChartSeriesPoint[] = points.map((p, i) => ({
      ...toCoord(i, p.ownersCount),
      label: p.periodLabel,
      value: p.ownersCount,
    }));

    const contractorsPoints: ChartSeriesPoint[] = points.map((p, i) => ({
      ...toCoord(i, p.contractorsCount),
      label: p.periodLabel,
      value: p.contractorsCount,
    }));

    const projectsPoints: ChartSeriesPoint[] = points.map((p, i) => ({
      ...toCoord(i, p.projectsCount),
      label: p.periodLabel,
      value: p.projectsCount,
    }));

    const toPolyline = (pts: ChartSeriesPoint[]): string =>
      pts.map((pt) => `${pt.x},${pt.y}`).join(' ');

    const gridSteps = [0, 0.25, 0.5, 0.75, 1];
    const gridLines = gridSteps.map((ratio) => ({
      y: Math.round((padTop + plotHeight - ratio * plotHeight) * 10) / 10,
      value: Math.round(maxVal * ratio),
    }));

    const labels = points.map((p, i) => ({
      x: toCoord(i, 0).x,
      text: p.periodLabel,
    }));

    return {
      ownersLine: toPolyline(ownersPoints),
      contractorsLine: toPolyline(contractorsPoints),
      projectsLine: toPolyline(projectsPoints),
      ownersPoints,
      contractorsPoints,
      projectsPoints,
      labels,
      gridLines,
    };
  });

  protected readonly donutSegments = computed<DonutSegmentModel[]>(() => {
    const current = this.stats();
    if (!current || current.userDistribution.length === 0) {
      return [];
    }

    const total = Math.max(
      1,
      current.userDistribution.reduce((sum, slice) => sum + slice.count, 0),
    );
    let cumulativeFraction = 0;

    return current.userDistribution.map((slice) => {
      const fraction = slice.count / total;
      const length = fraction * DONUT_CIRCUMFERENCE;
      const gap = Math.max(0, DONUT_CIRCUMFERENCE - length);
      const offset = -cumulativeFraction * DONUT_CIRCUMFERENCE;
      cumulativeFraction += fraction;

      return {
        role: slice.role,
        label: slice.label,
        count: slice.count,
        percentage: slice.percentage,
        color: ROLE_COLORS[slice.role],
        dashArray: `${length.toFixed(2)} ${gap.toFixed(2)}`,
        dashOffset: Math.round(offset * 100) / 100,
      };
    });
  });

  constructor() {
    this.loadDashboard('30d');
  }

  protected selectTimeframe(timeframe: DashboardTimeframe): void {
    if (timeframe === this.selectedTimeframe() && !this.errorMessage()) {
      return;
    }
    this.selectedTimeframe.set(timeframe);
    this.loadDashboard(timeframe);
  }

  protected refresh(): void {
    this.loadDashboard(this.selectedTimeframe());
  }

  protected priorityBadgeState(priority: 'high' | 'medium' | 'normal'): string {
    switch (priority) {
      case 'high':
        return 'Rejected';
      case 'medium':
        return 'Pending Review';
      default:
        return 'Active';
    }
  }

  protected priorityLabel(priority: 'high' | 'medium' | 'normal'): string {
    switch (priority) {
      case 'high':
        return 'Action Needed';
      case 'medium':
        return 'Follow-Up';
      default:
        return 'Oversight';
    }
  }

  private loadDashboard(timeframe: DashboardTimeframe): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.dashboardService
      .getDashboardStats(timeframe)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (data) => {
          this.stats.set(data);
          this.authService.setPendingVerificationsCount(
            data.kpis.pendingVerificationsCount + data.kpis.appealedVerificationsCount,
          );
        },
        error: (err: unknown) => {
          const message =
            typeof err === 'object' && err !== null && 'message' in err
              ? String((err as Partial<ApiErrorEnvelope>).message ?? '')
              : '';
          this.errorMessage.set(
            message || 'Failed to load platform executive governance telemetry.',
          );
        },
      });
  }
}
