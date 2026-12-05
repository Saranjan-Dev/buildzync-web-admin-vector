import { Routes } from '@angular/router';
import { adminAuthGuard, adminRoleGuard } from './core/guards';
import { AdminShellComponent } from './layouts/admin-shell/admin-shell.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'admin/dashboard' },

  {
    path: 'admin/auth',
    title: 'Sign In | BuildZync Platform Admin',
    data: { screenId: 'ADM-SCR-001', breadcrumb: 'Sign In' },
    loadComponent: () =>
      import('./features/auth/admin-login.component').then((m) => m.AdminLoginComponent),
  },

  {
    path: 'admin',
    component: AdminShellComponent,
    canActivate: [adminAuthGuard, adminRoleGuard],
    data: { roles: ['PlatformAdmin'] },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-003', breadcrumb: 'Dashboard' },
        loadComponent: () =>
          import('./features/dashboard/executive-dashboard.component').then(
            (m) => m.ExecutiveDashboardComponent,
          ),
      },
      {
        path: 'users',
        title: 'Users | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-004', breadcrumb: 'Users & Organisations' },
        loadComponent: () =>
          import('./features/users/admin-users.component').then((m) => m.AdminUsersComponent),
      },
      {
        path: 'projects',
        title: 'Projects | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-005', breadcrumb: 'Projects' },
        loadComponent: () =>
          import('./features/projects/admin-projects.component').then(
            (m) => m.AdminProjectsComponent,
          ),
      },
      {
        path: 'verifications',
        title: 'Verification Queue | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-006', breadcrumb: 'Verification' },
        loadComponent: () =>
          import('./features/verifications/verification-queue/verification-queue.component').then(
            (m) => m.VerificationQueueComponent,
          ),
      },
      {
        path: 'verifications/:submissionId',
        title: 'Case Review | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-006', breadcrumb: 'Verification Case Review' },
        loadComponent: () =>
          import('./features/verifications/verification-detail/verification-detail.component').then(
            (m) => m.VerificationDetailComponent,
          ),
      },
      { path: 'verification', pathMatch: 'full', redirectTo: 'verifications' },
      {
        path: 'notifications',
        title: 'Notifications | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-007', breadcrumb: 'Notifications' },
        loadComponent: () =>
          import('./features/notifications/admin-notifications.component').then(
            (m) => m.AdminNotificationsComponent,
          ),
      },
      {
        path: 'audit',
        title: 'Audit Log | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-008', breadcrumb: 'Audit Log' },
        loadComponent: () =>
          import('./features/audit/admin-audit.component').then((m) => m.AdminAuditComponent),
      },
      {
        path: 'settings',
        title: 'Settings | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-009', breadcrumb: 'Settings' },
        loadComponent: () =>
          import('./features/settings/admin-settings.component').then(
            (m) => m.AdminSettingsComponent,
          ),
      },
    ],
  },

  { path: '**', redirectTo: 'admin/dashboard' },
];
