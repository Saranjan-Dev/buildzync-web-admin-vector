import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import { ProjectGovernanceService } from '../../core/services/project-governance.service';
import { ToastService } from '../../core/services/toast.service';
import {
  AdminProjectDetailMetadata,
  AdminProjectMetadata,
  AdminProjectStatusCounts,
  ApiErrorEnvelope,
  ProjectComplianceStatus,
  ProjectStatus,
} from '../../data/models';
import {
  BzIconComponent,
  DataTableComponent,
  StatusBadgeComponent,
} from '../../shared/components';

interface StatusChip {
  value: ProjectStatus | 'ALL';
  label: string;
}

const STATUS_CHIPS: readonly StatusChip[] = [
  { value: 'ALL', label: 'All Projects' },
  { value: 'Active', label: 'Active' },
  { value: 'Tendering', label: 'Tendering' },
  { value: 'AgreementPending', label: 'Agreement Pending' },
  { value: 'OnHold', label: 'On Hold' },
  { value: 'HandedOver', label: 'Handed Over' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Draft', label: 'Draft' },
];

const DISTRICTS: readonly string[] = [
  'Colombo',
  'Gampaha',
  'Kandy',
  'Galle',
  'Kurunegala',
  'Matara',
];

/**
 * ADM-SCR-005: Projects & Construction Oversight (/admin/projects).
 * Strictly metadata-only projections under default privacy lock.
 */
@Component({
  selector: 'app-project-oversight',
  standalone: true,
  imports: [FormsModule, DatePipe, BzIconComponent, StatusBadgeComponent, DataTableComponent],
  templateUrl: './project-oversight.component.html',
  styleUrl: './project-oversight.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectOversightComponent {
  private readonly projectService = inject(ProjectGovernanceService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statusChips = STATUS_CHIPS;
  protected readonly districts = DISTRICTS;

  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly projects = signal<AdminProjectMetadata[]>([]);
  protected readonly totalCount = signal<number>(0);
  protected readonly statusCounts = signal<AdminProjectStatusCounts>({});

  protected readonly searchQuery = signal<string>('');
  protected readonly statusFilter = signal<ProjectStatus | 'ALL'>('ALL');
  protected readonly districtFilter = signal<string>('ALL');
  protected readonly complianceFilter = signal<ProjectComplianceStatus | 'ALL'>('ALL');
  protected readonly page = signal<number>(1);
  protected readonly pageSize = 10;

  protected readonly drawerOpen = signal<boolean>(false);
  protected readonly detailLoading = signal<boolean>(false);
  protected readonly selectedProject = signal<AdminProjectDetailMetadata | null>(null);

  protected readonly hasActiveFilters = computed<boolean>(
    () =>
      Boolean(this.searchQuery()) ||
      this.statusFilter() !== 'ALL' ||
      this.districtFilter() !== 'ALL' ||
      this.complianceFilter() !== 'ALL',
  );

  constructor() {
    this.loadProjects();
  }

  protected countForStatus(status: ProjectStatus | 'ALL'): number {
    return this.statusCounts()[status] ?? 0;
  }

  protected selectStatus(status: ProjectStatus | 'ALL'): void {
    this.statusFilter.set(status);
    this.page.set(1);
    this.loadProjects();
  }

  protected onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.page.set(1);
    this.loadProjects();
  }

  protected onDistrictChange(value: string): void {
    this.districtFilter.set(value);
    this.page.set(1);
    this.loadProjects();
  }

  protected onComplianceChange(value: ProjectComplianceStatus | 'ALL'): void {
    this.complianceFilter.set(value);
    this.page.set(1);
    this.loadProjects();
  }

  protected onPageChange(nextPage: number): void {
    this.page.set(nextPage);
    this.loadProjects();
  }

  protected clearFilters(): void {
    this.searchQuery.set('');
    this.statusFilter.set('ALL');
    this.districtFilter.set('ALL');
    this.complianceFilter.set('ALL');
    this.page.set(1);
    this.loadProjects();
  }

  protected openProjectDetail(project: AdminProjectMetadata): void {
    this.drawerOpen.set(true);
    this.detailLoading.set(true);
    this.selectedProject.set(null);

    this.projectService
      .getProjectDetail(project.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.detailLoading.set(false)),
      )
      .subscribe({
        next: (detail) => this.selectedProject.set(detail),
        error: (err: unknown) => {
          this.drawerOpen.set(false);
          this.toast.error('Metadata Load Failed', this.extractError(err));
        },
      });
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  protected loadProjects(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      list: this.projectService.getProjects({
        search: this.searchQuery(),
        status: this.statusFilter(),
        district: this.districtFilter(),
        complianceStatus: this.complianceFilter(),
        page: this.page(),
        pageSize: this.pageSize,
      }),
      counts: this.projectService.getStatusCounts(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: ({ list, counts }) => {
          this.projects.set(list.items);
          this.totalCount.set(list.totalCount);
          this.statusCounts.set(counts);
        },
        error: (err: unknown) => {
          this.errorMessage.set(this.extractError(err));
        },
      });
  }

  private extractError(err: unknown): string {
    if (typeof err === 'object' && err !== null && 'message' in err) {
      const msg = String((err as Partial<ApiErrorEnvelope>).message ?? '');
      if (msg) {
        return msg;
      }
    }
    return 'Unable to load project metadata registry.';
  }
}
