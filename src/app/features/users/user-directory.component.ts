import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { ToastService } from '../../core/services/toast.service';
import { UserGovernanceService } from '../../core/services/user-governance.service';
import { exportSanitizedCsv } from '../../core/utils/csv-export.util';
import {
  AdminUserAccount,
  AdminUserDetail,
  ApiErrorEnvelope,
  SystemRole,
  UserAccountState,
} from '../../data/models';
import {
  BzIconComponent,
  ConfirmModalComponent,
  DataTableComponent,
  StatusBadgeComponent,
} from '../../shared/components';

interface RoleTab {
  value: SystemRole | 'ALL';
  label: string;
}

const ROLE_TABS: readonly RoleTab[] = [
  { value: 'ALL', label: 'All Roles' },
  { value: 'ProjectOwner', label: 'Project Owners' },
  { value: 'ContractorPM', label: 'Contractors' },
  { value: 'SiteSupervisor', label: 'Site Supervisors' },
  { value: 'SiteEngineer', label: 'Site Engineers' },
  { value: 'PlatformAdmin', label: 'Platform Admins' },
];

const POLICY_REFERENCES: readonly string[] = [
  'POL-ACC-01 — Terms of Governance Violation',
  'POL-VER-04 — Expired or Invalid CIDA / BRN',
  'POL-SEC-02 — Suspicious Credential Activity',
  'POL-FRAUD-03 — Misrepresentation or Collusion Alert',
];

/**
 * ADM-SCR-004: Users & Organizations Directory (/admin/users).
 * Enforces independent accountState vs verificationState and blocks self-suspension.
 */
@Component({
  selector: 'app-user-directory',
  standalone: true,
  imports: [
    FormsModule,
    DatePipe,
    BzIconComponent,
    StatusBadgeComponent,
    DataTableComponent,
    ConfirmModalComponent,
  ],
  templateUrl: './user-directory.component.html',
  styleUrl: './user-directory.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserDirectoryComponent {
  private readonly userService = inject(UserGovernanceService);
  private readonly authService = inject(AdminAuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly roleTabs = ROLE_TABS;
  protected readonly policyReferences = POLICY_REFERENCES;

  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly users = signal<AdminUserAccount[]>([]);
  protected readonly totalCount = signal<number>(0);

  protected readonly searchQuery = signal<string>('');
  protected readonly roleFilter = signal<SystemRole | 'ALL'>('ALL');
  protected readonly stateFilter = signal<UserAccountState | 'ALL'>('ALL');
  protected readonly page = signal<number>(1);
  protected readonly pageSize = 10;

  protected readonly drawerOpen = signal<boolean>(false);
  protected readonly detailLoading = signal<boolean>(false);
  protected readonly selectedUser = signal<AdminUserDetail | null>(null);

  protected readonly sanctionModalMode = signal<'suspend' | 'reinstate' | null>(null);
  protected readonly sanctionTarget = signal<AdminUserAccount | null>(null);
  protected readonly sanctionPolicyRef = signal<string>(POLICY_REFERENCES[0]);
  protected readonly sanctionReason = signal<string>('');
  protected readonly sanctionSubmitting = signal<boolean>(false);

  protected readonly currentAdminId = computed<string | null>(
    () => this.authService.currentAdmin()?.id ?? null,
  );

  protected readonly activeCount = computed<number>(
    () => this.users().filter((u) => u.accountState === 'Active').length,
  );
  protected readonly suspendedCount = computed<number>(
    () => this.users().filter((u) => u.accountState === 'Suspended').length,
  );
  protected readonly mfaEnabledCount = computed<number>(
    () => this.users().filter((u) => u.mfaEnabled).length,
  );

  protected readonly sanctionModalInvalid = computed<boolean>(() => {
    const mode = this.sanctionModalMode();
    if (!mode) {
      return true;
    }
    if (this.sanctionReason().trim().length < 10) {
      return true;
    }
    return mode === 'suspend' && !this.sanctionPolicyRef().trim();
  });

  constructor() {
    this.loadUsers();
  }

  protected selectRole(role: SystemRole | 'ALL'): void {
    this.roleFilter.set(role);
    this.page.set(1);
    this.loadUsers();
  }

  protected onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.page.set(1);
    this.loadUsers();
  }

  protected onStateChange(value: UserAccountState | 'ALL'): void {
    this.stateFilter.set(value);
    this.page.set(1);
    this.loadUsers();
  }

  protected onPageChange(nextPage: number): void {
    this.page.set(nextPage);
    this.loadUsers();
  }

  protected clearFilters(): void {
    this.searchQuery.set('');
    this.roleFilter.set('ALL');
    this.stateFilter.set('ALL');
    this.page.set(1);
    this.loadUsers();
  }

  protected isSelfAccount(userId: string): boolean {
    return this.currentAdminId() === userId;
  }

  protected openUserProfile(user: AdminUserAccount): void {
    this.drawerOpen.set(true);
    this.detailLoading.set(true);
    this.selectedUser.set(null);

    this.userService
      .getUserById(user.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.detailLoading.set(false)),
      )
      .subscribe({
        next: (detail) => this.selectedUser.set(detail),
        error: (err: unknown) => {
          this.drawerOpen.set(false);
          this.toast.error('Profile Load Failed', this.extractError(err));
        },
      });
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  protected openSuspendModal(user: AdminUserAccount): void {
    if (this.isSelfAccount(user.id)) {
      this.toast.warning(
        'Self-Suspension Blocked',
        'Administrators cannot suspend their own active governance account.',
      );
      return;
    }
    this.sanctionTarget.set(user);
    this.sanctionPolicyRef.set(POLICY_REFERENCES[0]);
    this.sanctionReason.set('');
    this.sanctionModalMode.set('suspend');
  }

  protected openReinstateModal(user: AdminUserAccount): void {
    this.sanctionTarget.set(user);
    this.sanctionReason.set('');
    this.sanctionModalMode.set('reinstate');
  }

  protected closeSanctionModal(): void {
    if (this.sanctionSubmitting()) {
      return;
    }
    this.sanctionModalMode.set(null);
    this.sanctionTarget.set(null);
  }

  protected confirmSanctionAction(): void {
    const mode = this.sanctionModalMode();
    const target = this.sanctionTarget();
    if (!mode || !target || this.sanctionModalInvalid()) {
      return;
    }

    this.sanctionSubmitting.set(true);
    const request$ =
      mode === 'suspend'
        ? this.userService.restrictUser(target.id, {
            action: 'Suspend',
            policyReference: this.sanctionPolicyRef().split('—')[0].trim(),
            rationale: this.sanctionReason().trim(),
            expectedVersion: target.version,
          })
        : this.userService.reactivateUser(target.id, {
            rationale: this.sanctionReason().trim(),
            expectedVersion: target.version,
          });

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.sanctionSubmitting.set(false)),
      )
      .subscribe({
        next: (updatedDetail) => {
          this.sanctionModalMode.set(null);
          this.sanctionTarget.set(null);
          if (this.selectedUser()?.id === updatedDetail.id) {
            this.selectedUser.set(updatedDetail);
          }
          this.toast.success(
            mode === 'suspend' ? 'Account Suspended' : 'Account Reinstated',
            `${updatedDetail.fullName} is now ${updatedDetail.accountState} (tokenVersion v${updatedDetail.tokenVersion}).`,
          );
          this.loadUsers();
        },
        error: (err: unknown) => {
          this.toast.error('Governance Action Failed', this.extractError(err));
        },
      });
  }

  protected exportDirectoryCsv(): void {
    const rows = this.users();
    if (rows.length === 0) {
      this.toast.info('Nothing to Export', 'No user records match the current filters.');
      return;
    }

    exportSanitizedCsv(
      'buildzync-users-directory.csv',
      [
        'User ID',
        'Full Name',
        'Email',
        'Role',
        'Organisation',
        'Account State',
        'MFA Enabled',
        'Token Version',
        'Last Login',
      ],
      rows.map((u) => [
        u.id,
        u.fullName,
        u.email,
        u.accountCategory,
        u.organisationName ?? 'Individual / Independent',
        u.accountState,
        u.mfaEnabled ? 'Yes' : 'No',
        `v${u.tokenVersion}`,
        u.lastLoginAt,
      ]),
    );

    this.toast.success('Directory Exported', `Exported ${rows.length} user record(s) to CSV.`);
  }

  protected userInitials(fullName: string): string {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return 'BZ';
    }
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  protected avatarClass(role: SystemRole): string {
    switch (role) {
      case 'ProjectOwner':
        return 'ap-avatar ap-avatar--blue';
      case 'ContractorPM':
        return 'ap-avatar ap-avatar--orange';
      case 'SiteSupervisor':
        return 'ap-avatar ap-avatar--green';
      case 'SiteEngineer':
        return 'ap-avatar ap-avatar--purple';
      default:
        return 'ap-avatar ap-avatar--red';
    }
  }

  protected loadUsers(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.userService
      .getUsers({
        search: this.searchQuery(),
        role: this.roleFilter(),
        accountState: this.stateFilter(),
        page: this.page(),
        pageSize: this.pageSize,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (envelope) => {
          this.users.set(envelope.items);
          this.totalCount.set(envelope.totalCount);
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
    return 'Unable to complete user directory request.';
  }
}
