import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, finalize } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { ContractorVerificationService } from '../../core/services/contractor-verification.service';
import { DisputeService } from '../../core/services/dispute.service';
import {
  BzIconComponent,
  BzIconName,
  ConfirmModalComponent,
} from '../../shared/components';

interface AdminNavItem {
  label: string;
  route: string;
  icon: BzIconName;
  badgeType?: 'verificationCount' | 'disputesCount' | 'unreadDot';
}

const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  { label: 'Dashboard', route: '/admin/dashboard', icon: 'dashboard' },
  { label: 'Users', route: '/admin/users', icon: 'users' },
  { label: 'Projects', route: '/admin/projects', icon: 'briefcase' },
  {
    label: 'Verification',
    route: '/admin/verifications',
    icon: 'shield',
    badgeType: 'verificationCount',
  },
  {
    label: 'Disputes',
    route: '/admin/disputes',
    icon: 'scale',
    badgeType: 'disputesCount',
  },
  { label: 'AI & RAG', route: '/admin/ai-governance', icon: 'cpu' },
  {
    label: 'Notifications',
    route: '/admin/notifications',
    icon: 'bell',
    badgeType: 'unreadDot',
  },
  { label: 'Audit Logs', route: '/admin/audit-logs', icon: 'file' },
  { label: 'Settings', route: '/admin/settings', icon: 'settings' },
];

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    BzIconComponent,
    ConfirmModalComponent,
  ],
  templateUrl: './admin-shell.component.html',
  styleUrl: './admin-shell.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminShellComponent {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly verificationService = inject(ContractorVerificationService);
  private readonly disputeService = inject(DisputeService);
  protected readonly authService = inject(AdminAuthService);

  protected readonly navItems = ADMIN_NAV_ITEMS;
  protected readonly mobileOpen = signal<boolean>(false);
  protected readonly userMenuOpen = signal<boolean>(false);
  protected readonly signOutModalOpen = signal<boolean>(false);
  protected readonly activeBreadcrumb = signal<string>('Dashboard');

  protected readonly pendingVerifications = this.authService.pendingVerificationsCount;
  protected readonly openDisputesCount = signal<number>(0);
  protected readonly hasUnreadNotifications = this.authService.hasUnreadNotifications;

  protected readonly adminDisplayName = computed<string>(
    () => this.authService.currentAdmin()?.fullName ?? 'Platform Admin',
  );

  protected readonly adminDisplayEmail = computed<string>(
    () => this.authService.currentAdmin()?.email ?? 'Governance Console',
  );

  protected readonly adminInitials = computed<string>(() => {
    const name = this.adminDisplayName().trim();
    if (!name) {
      return 'PA';
    }
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  });

  constructor() {
    this.syncBreadcrumbFromRoute();

    this.verificationService
      .getStatusCounts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (counts) => {
          this.authService.setPendingVerificationsCount(
            counts['Pending Review'] + counts['Appealed'],
          );
        },
      });

    this.disputeService
      .getOpenDisputesCount()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (count) => this.openDisputesCount.set(count),
      });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.syncBreadcrumbFromRoute();
        this.mobileOpen.set(false);
        this.userMenuOpen.set(false);
      });
  }

  protected toggleMobileDrawer(): void {
    this.mobileOpen.update((open) => !open);
  }

  protected closeMobileDrawer(): void {
    this.mobileOpen.set(false);
  }

  protected toggleUserMenu(): void {
    this.userMenuOpen.update((open) => !open);
  }

  protected openSignOutModal(): void {
    this.userMenuOpen.set(false);
    this.signOutModalOpen.set(true);
  }

  protected cancelSignOut(): void {
    this.signOutModalOpen.set(false);
  }

  protected confirmSignOut(): void {
    this.signOutModalOpen.set(false);
    this.authService
      .signOut()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => void this.router.navigate(['/admin/auth'])),
      )
      .subscribe();
  }

  private syncBreadcrumbFromRoute(): void {
    let route: ActivatedRoute | null = this.activatedRoute;
    while (route?.firstChild) {
      route = route.firstChild;
    }
    const breadcrumb = route?.snapshot.data['breadcrumb'];
    if (typeof breadcrumb === 'string' && breadcrumb.length > 0) {
      this.activeBreadcrumb.set(breadcrumb);
    }
  }
}
