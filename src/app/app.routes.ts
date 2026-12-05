import { Routes } from '@angular/router';
import { adminAuthGuard, adminRoleGuard } from './core/guards';
import { AdminShellComponent } from './layouts/admin-shell/admin-shell.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'admin/dashboard' },

  { path: 'login', pathMatch: 'full', redirectTo: 'admin/auth' },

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
          import('./features/users/user-directory.component').then(
            (m) => m.UserDirectoryComponent,
          ),
      },
      {
        path: 'projects',
        title: 'Projects | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-005', breadcrumb: 'Projects' },
        loadComponent: () =>
          import('./features/projects/project-oversight.component').then(
            (m) => m.ProjectOversightComponent,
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
        path: 'disputes',
        title: 'Disputes & Escalations | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-010', breadcrumb: 'Disputes & Escalations' },
        loadComponent: () =>
          import('./features/disputes/dispute-queue/dispute-queue.component').then(
            (m) => m.DisputeQueueComponent,
          ),
      },
      {
        path: 'disputes/:disputeId',
        title: 'Dispute Case Review | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-010', breadcrumb: 'Dispute Ruling' },
        loadComponent: () =>
          import('./features/disputes/dispute-detail/dispute-detail.component').then(
            (m) => m.DisputeDetailComponent,
          ),
      },
      {
        path: 'ai-governance',
        title: 'AI & RAG Governance | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-011', breadcrumb: 'AI & RAG Governance' },
        loadComponent: () =>
          import('./features/ai-governance/ai-governance.component').then(
            (m) => m.AiGovernanceComponent,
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
        path: 'audit-logs',
        title: 'Audit Logs | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-008', breadcrumb: 'Audit Logs' },
        loadComponent: () =>
          import('./features/audit-logs/audit-logs.component').then((m) => m.AuditLogsComponent),
      },
      { path: 'audit', pathMatch: 'full', redirectTo: 'audit-logs' },
      {
        path: 'settings',
        title: 'Settings | BuildZync Platform Admin',
        data: { screenId: 'ADM-SCR-009', breadcrumb: 'System Settings' },
        loadComponent: () =>
          import('./features/settings/system-settings.component').then(
            (m) => m.SystemSettingsComponent,
          ),
      },
    ],
  },

  { path: '**', redirectTo: 'admin/dashboard' },
];
