import { Routes } from '@angular/router';
import { adminMfaGuard } from './core/guards/admin-mfa.guard';
import { AdminShellComponent } from './layouts/admin-shell/admin-shell.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'admin/dashboard' },

  {
    path: 'admin/auth',
    title: 'Sign In | BuildZync Platform Admin',
    data: { screenId: 'ADM-SCR-001', breadcrumb: 'Sign In' },
    loadComponent: () =>
      import('./features/auth/admin-auth.component').then((m) => m.AdminAuthComponent),
  },

  {
    path: 'admin',
    component: AdminShellComponent,
    canActivate: [adminMfaGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-003', breadcrumb: 'Dashboard' },
        loadComponent: () =>
          import('./features/dashboard/admin-dashboard.component').then(
            (m) => m.AdminDashboardComponent,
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
        path: 'verification',
        title: 'Verification | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-006', breadcrumb: 'Verification' },
        loadComponent: () =>
          import('./features/verification/admin-verification.component').then(
            (m) => m.AdminVerificationComponent,
          ),
      },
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
